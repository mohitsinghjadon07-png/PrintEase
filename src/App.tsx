
import { useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Image as ImageIcon,
  Layers,
  Printer,
  UploadCloud,
  X,
  Minus,
  Plus,
  CreditCard,
  LoaderCircle
} from 'lucide-react'

import * as pdfjsLib from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { renderAsync } from 'docx-preview'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker


type Mode = 'bw' | 'colour'
type Finish = 'none' | 'lamination' | 'spiral'

const rates: Record<Mode, number> = {
  bw: 2,
  colour: 10
}

const money = (amount: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount)

const getExtension = (file: File) =>
  file.name.split('.').pop()?.toLowerCase() || ''

async function detectPages(file: File): Promise<number> {
  const extension = getExtension(file)
  const buffer = await file.arrayBuffer()

  // PDF: read the actual page count.
  if (extension === 'pdf') {
    // @ts-ignore - PDF.js is loaded from a CDN; no npm install required.
    const pdfjs = await import(
      /* @vite-ignore */
      'https://esm.sh/pdfjs-dist@4.10.38/build/pdf.mjs'
    )

    pdfjs.GlobalWorkerOptions.workerSrc =
      'https://esm.sh/pdfjs-dist@4.10.38/build/pdf.worker.mjs'

    const pdf = await pdfjs.getDocument({
      data: new Uint8Array(buffer)
    }).promise

    const count = pdf.numPages
    await pdf.destroy()

    return Math.max(1, count)
  }

  // DOCX: render the document in the browser and count rendered pages.
  if (extension === 'docx') {
    // @ts-ignore - docx-preview is loaded from a CDN; no npm install required.
    const docxPreview = await import(
      /* @vite-ignore */
      'https://esm.sh/docx-preview@0.3.6'
    )

    const container = document.createElement('div')

    container.style.position = 'fixed'
    container.style.left = '-12000px'
    container.style.top = '0'
    container.style.width = '900px'
    container.style.visibility = 'hidden'
    container.style.pointerEvents = 'none'

    document.body.appendChild(container)

    try {
      await docxPreview.renderAsync(
        buffer,
        container,
        undefined,
        {
          className: 'docx-preview',
          inWrapper: true,
          breakPages: true,
          ignoreLastRenderedPageBreak: false
        }
      )

      const renderedPages = container.querySelectorAll(
        'section.docx'
      ).length

      return Math.max(1, renderedPages)
    } finally {
      container.remove()
    }
  }

  // Image files count as one page.
  if (['jpg', 'jpeg', 'png', 'webp'].includes(extension)) {
    return 1
  }

  throw new Error(
    'Unsupported file. Please upload PDF, DOCX, JPG, PNG or WEBP.'
  )
}

export default function App() {
  const fileInput = useRef<HTMLInputElement>(null)
  const uploadRequest = useRef(0)

  const [file, setFile] = useState<File | null>(null)
  const [step, setStep] = useState(0)
  const [mode, setMode] = useState<Mode>('bw')
  const [sides, setSides] = useState<'single' | 'double'>('single')
  const [pages, setPages] = useState(1)
  const [copies, setCopies] = useState(1)
  const [finish, setFinish] = useState<Finish>('none')
  const [error, setError] = useState('')
  const [isReading, setIsReading] = useState(false)
  const [pageNote, setPageNote] = useState('')

  const total = useMemo(() => {
    const printCost = pages * copies * rates[mode]

    const finishingCost =
      finish === 'lamination'
        ? 20 * copies
        : finish === 'spiral'
          ? 25 * copies
          : 0

    return printCost + finishingCost
  }, [pages, copies, mode, finish])

  const pickFile = async (picked?: File) => {
    if (!picked) return

    const currentRequest = ++uploadRequest.current
    const extension = getExtension(picked)

    const allowedExtensions = [
      'pdf',
      'docx',
      'jpg',
      'jpeg',
      'png',
      'webp'
    ]

    if (!allowedExtensions.includes(extension)) {
      setError(
        'Unsupported file. Upload PDF, DOCX, JPG, PNG or WEBP.'
      )
      return
    }

    if (picked.size > 20 * 1024 * 1024) {
      setError('File must be smaller than 20 MB.')
      return
    }

    if (picked.size === 0) {
      setError('This file is empty. Please select another file.')
      return
    }

    setIsReading(true)
    setError('')
    setFile(null)
    setPages(1)
    setPageNote('')

    try {
      const detectedCount = await detectPages(picked)

      // Ignore an older upload if the user selected another file.
      if (currentRequest !== uploadRequest.current) return

      setFile(picked)
      setPages(detectedCount)

      if (extension === 'docx') {
        setPageNote(
          'DOCX page count is based on browser rendering. Final pagination may vary.'
        )
      } else if (extension === 'pdf') {
        setPageNote('PDF page count detected from the original file.')
      } else {
        setPageNote('Image file counted as one page.')
      }
    } catch (err) {
      console.error('Document reading error:', err)

      if (currentRequest === uploadRequest.current) {
        setError(
          'Could not read this document. Please try another file.'
        )
      }
    } finally {
      if (currentRequest === uploadRequest.current) {
        setIsReading(false)
      }
    }
  }

  const removeFile = () => {
    uploadRequest.current++
    setFile(null)
    setPages(1)
    setPageNote('')
    setError('')
    setIsReading(false)

    if (fileInput.current) {
      fileInput.current.value = ''
    }
  }

  const next = () => {
    if (step === 0 && !file) {
      setError('Please upload a document first.')
      return
    }

    if (isReading) return

    setError('')
    setStep(current => Math.min(3, current + 1))
  }

  const back = () => {
    setError('')
    setStep(current => Math.max(0, current - 1))
  }

  const updateCopies = (delta: number) => {
    setCopies(current =>
      Math.max(1, Math.min(99, current + delta))
    )
  }

  const newOrder = () => {
    removeFile()
    setStep(0)
    setMode('bw')
    setSides('single')
    setCopies(1)
    setFinish('none')
  }

  return (
    <main className="site-shell">
      <header className="topbar">
        <a className="brand" href="#">
          <span className="brand-icon">
            <Printer size={19} />
          </span>
          <span>Photocopy</span>
        </a>

        <span className="top-note">
          <i /> ONLINE PRINT ORDER
        </span>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">DOCUMENT PRINTING</span>
          <h1>
            Your documents.
            <br />
            <em>Print-ready.</em>
          </h1>
        </div>

        <div className="hero-art">
          <div className="paper paper-back" />
          <div className="paper paper-front">
            <span />
            <span />
            <span />
            <b />
          </div>
          <div className="art-orbit">
            <Printer size={27} />
          </div>
        </div>
      </section>

      <div className="progress-wrap">
        {['Upload', 'Print setup', 'Finishing', 'Summary'].map(
          (label, index) => (
            <div
              className={`progress-step ${
                step >= index ? 'active' : ''
              }`}
              key={label}
            >
              <span>
                {step > index ? <Check size={14} /> : index + 1}
              </span>
              <small>{label}</small>
            </div>
          )
        )}
      </div>

      <section className="order-card">
        {/* STEP 1: UPLOAD */}

        {step === 0 && (
          <div className="step-content">
            <div className="section-heading">
              <div>
                <span className="eyebrow">STEP 01</span>
                <h2>Upload your document</h2>
              </div>
              <FileText className="heading-icon" />
            </div>

            <p className="supporting">
              Select the file you want to print.
            </p>

            {!file ? (
              <button
                type="button"
                className={`upload-zone ${
                  isReading ? 'uploading' : ''
                }`}
                onClick={() => fileInput.current?.click()}
                onDragOver={event => event.preventDefault()}
                onDrop={event => {
                  event.preventDefault()
                  void pickFile(event.dataTransfer.files[0])
                }}
                disabled={isReading}
              >
                <span className="upload-icon">
                  {isReading ? (
                    <LoaderCircle className="spin" size={27} />
                  ) : (
                    <UploadCloud size={27} />
                  )}
                </span>

                <strong>
                  {isReading
                    ? 'Reading your document...'
                    : 'Choose a file to upload'}
                </strong>

                <span>
                  {isReading
                    ? 'Please wait while we detect the pages.'
                    : 'or drag and drop it here'}
                </span>

                <small>
                  PDF, DOCX, JPG, PNG, WEBP · Maximum 20 MB
                </small>
              </button>
            ) : (
              <div className="file-row">
                <span className="file-icon">
                  {['jpg', 'jpeg', 'png', 'webp'].includes(
                    getExtension(file)
                  ) ? (
                    <ImageIcon />
                  ) : (
                    <FileText />
                  )}
                </span>

                <div className="file-meta">
                  <strong>{file.name}</strong>
                  <small>
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </small>
                </div>

                <button
                  type="button"
                  className="icon-button"
                  onClick={removeFile}
                  aria-label="Remove file"
                >
                  <X size={18} />
                </button>
              </div>
            )}

            {isReading && (
              <div className="reading-status">
                <LoaderCircle className="spin" size={15} />
                Detecting document pages...
              </div>
            )}

            <input
              ref={fileInput}
              hidden
              type="file"
              accept=".pdf,.docx,.jpg,.jpeg,.png,.webp"
              onChange={event => {
                void pickFile(event.target.files?.[0])
                event.target.value = ''
              }}
            />
          </div>
        )}

        {/* STEP 2: PRINT SETTINGS */}

        {step === 1 && (
          <div className="step-content">
            <div className="section-heading">
              <div>
                <span className="eyebrow">STEP 02</span>
                <h2>Choose print settings</h2>
              </div>
              <Layers className="heading-icon" />
            </div>

            <p className="supporting">
              Choose how your document should be printed.
            </p>

            <div className="detected-pages">
              <div className="detected-page-icon">
                <FileText size={19} />
              </div>
              <div>
                <small>DETECTED PAGES</small>
                <strong>
                  {pages} {pages === 1 ? 'Page' : 'Pages'}
                </strong>
              </div>
              <Check className="detected-check" size={18} />
            </div>

            {pageNote && (
              <p className="page-note">{pageNote}</p>
            )}

            <label className="field-title">PRINT COLOUR</label>

            <div className="choice-grid two">
              <button
                type="button"
                className={`choice-card ${
                  mode === 'bw' ? 'selected' : ''
                }`}
                onClick={() => setMode('bw')}
              >
                <span className="choice-symbol monochrome">
                  B/W
                </span>
                <span>
                  <b>Black &amp; white</b>
                  <small>₹2 per page</small>
                </span>
                <i className="radio-dot" />
              </button>

              <button
                type="button"
                className={`choice-card ${
                  mode === 'colour' ? 'selected' : ''
                }`}
                onClick={() => setMode('colour')}
              >
                <span className="choice-symbol colour-symbol">
                  <i />
                  <i />
                  <i />
                </span>
                <span>
                  <b>Colour</b>
                  <small>₹10 per page</small>
                </span>
                <i className="radio-dot" />
              </button>
            </div>

            <label className="field-title spaced">
              PRINT SIDES
            </label>

            <div className="choice-grid two">
              <button
                type="button"
                className={`choice-card ${
                  sides === 'single' ? 'selected' : ''
                }`}
                onClick={() => setSides('single')}
              >
                <span className="side-icon">1</span>
                <span>
                  <b>Single-sided</b>
                  <small>Print on one side</small>
                </span>
                <i className="radio-dot" />
              </button>

              <button
                type="button"
                className={`choice-card ${
                  sides === 'double' ? 'selected' : ''
                }`}
                onClick={() => setSides('double')}
              >
                <span className="side-icon double">2</span>
                <span>
                  <b>Double-sided</b>
                  <small>Print on both sides</small>
                </span>
                <i className="radio-dot" />
              </button>
            </div>

            <div className="copies-field">
              <div>
                <label className="field-title">COPIES</label>
                <p className="copies-help">
                  Number of sets to print
                </p>
              </div>

              <div className="stepper">
                <button
                  type="button"
                  onClick={() => updateCopies(-1)}
                  aria-label="Decrease copies"
                >
                  <Minus size={15} />
                </button>

                <strong>{copies}</strong>

                <button
                  type="button"
                  onClick={() => updateCopies(1)}
                  aria-label="Increase copies"
                >
                  <Plus size={15} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: FINISHING */}

        {step === 2 && (
          <div className="step-content">
            <div className="section-heading">
              <div>
                <span className="eyebrow">STEP 03</span>
                <h2>Finishing options</h2>
              </div>
              <Layers className="heading-icon" />
            </div>

            <p className="supporting">
              Choose an additional finishing service, if required.
            </p>

            <div className="finish-options">
              <button
                type="button"
                className={`finish-option ${
                  finish === 'none' ? 'selected' : ''
                }`}
                onClick={() => setFinish('none')}
              >
                <span className="finish-illustration">—</span>
                <span>
                  <b>No finishing</b>
                  <small>Standard printout</small>
                </span>
                <strong>₹0</strong>
                <i className="radio-dot" />
              </button>

              <button
                type="button"
                className={`finish-option ${
                  finish === 'lamination' ? 'selected' : ''
                }`}
                onClick={() => setFinish('lamination')}
              >
                <span className="finish-illustration">
                  <Layers size={22} />
                </span>
                <span>
                  <b>Lamination</b>
                  <small>Protective document finish</small>
                </span>
                <strong>₹20 / copy</strong>
                <i className="radio-dot" />
              </button>

              <button
                type="button"
                className={`finish-option ${
                  finish === 'spiral' ? 'selected' : ''
                }`}
                onClick={() => setFinish('spiral')}
              >
                <span className="finish-illustration">▤</span>
                <span>
                  <b>Spiral binding</b>
                  <small>Bound document finish</small>
                </span>
                <strong>₹25 / copy</strong>
                <i className="radio-dot" />
              </button>
            </div>

            <p className="note">
              Finishing charges are demo prices and are applied per copy.
              Confirm actual rates with the print shop.
            </p>
          </div>
        )}

        {/* STEP 4: SUMMARY */}

        {step === 3 && (
          <div className="step-content">
            <div className="section-heading">
              <div>
                <span className="eyebrow">STEP 04</span>
                <h2>Review your order</h2>
              </div>
              <Check className="heading-icon" />
            </div>

            <p className="supporting">
              Check your order and estimated bill.
            </p>

            <div className="summary-file">
              <FileText />

              <div>
                <b>{file?.name}</b>
                <small>
                  {file
                    ? `${(file.size / 1024 / 1024).toFixed(2)} MB`
                    : ''}
                </small>
              </div>
            </div>

            <div className="summary-lines">
              <div>
                <span>Print type</span>
                <b>
                  {mode === 'bw' ? 'Black & white' : 'Colour'}
                </b>
              </div>

              <div>
                <span>Print sides</span>
                <b>
                  {sides === 'single'
                    ? 'Single-sided'
                    : 'Double-sided'}
                </b>
              </div>

              <div>
                <span>Detected pages</span>
                <b>{pages}</b>
              </div>

              <div>
                <span>Copies</span>
                <b>{copies}</b>
              </div>

              <div>
                <span>Finishing</span>
                <b>
                  {finish === 'none'
                    ? 'None'
                    : finish === 'lamination'
                      ? 'Lamination'
                      : 'Spiral binding'}
                </b>
              </div>
            </div>

            <div className="bill-total">
              <span>Estimated total</span>
              <strong>{money(total)}</strong>
            </div>

            <p className="note">
              Demo estimate only. No payment is collected and no
              document is sent to the shop yet.
            </p>

            <button
              type="button"
              className="payment-placeholder"
              disabled
            >
              <CreditCard size={17} />
              Payment integration not connected
            </button>
          </div>
        )}

        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}

        <div className="card-actions">
          {step > 0 ? (
            <button
              type="button"
              className="back-button"
              onClick={back}
            >
              <ArrowLeft size={16} />
              Back
            </button>
          ) : (
            <span />
          )}

          {step < 3 ? (
            <button
              type="button"
              className="next-button"
              onClick={next}
              disabled={isReading || (step === 0 && !file)}
            >
              Continue <ArrowRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              className="next-button"
              onClick={newOrder}
            >
              New order <ArrowRight size={16} />
            </button>
          )}
        </div>
      </section>

      <footer>
        <span className="footer-brand">Photocopy</span>
        <span>Print order interface</span>
      </footer>
    </main>
  )
}
