
import { useEffect, useMemo, useRef, useState } from 'react'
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
  LoaderCircle,
  RotateCw,
  ShieldCheck,
  Smartphone,
  Copy
} from 'lucide-react'

import * as pdfjsLib from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { renderAsync } from 'docx-preview'

import './payment-ui.css'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker

type Mode = 'bw' | 'colour'
type Finish = 'none' | 'lamination' | 'spiral'
type ToastType = 'loading' | 'success' | 'error'

const UPI_ID = '8518081151@ybl'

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

  if (extension === 'pdf') {
    const pdf = await pdfjsLib.getDocument({
      data: new Uint8Array(buffer)
    }).promise

    try {
      return pdf.numPages
    } finally {
      await pdf.destroy()
    }
  }

  if (extension === 'docx') {
    const container = document.createElement('div')

    container.style.position = 'fixed'
    container.style.left = '-12000px'
    container.style.top = '0'
    container.style.width = '900px'
    container.style.visibility = 'hidden'

    document.body.appendChild(container)

    try {
      await renderAsync(buffer, container, undefined, {
        className: 'docx-preview',
        inWrapper: true,
        breakPages: true,
        ignoreLastRenderedPageBreak: false
      })

      const count = container.querySelectorAll('section.docx').length

      if (count < 1) {
        throw new Error('Could not detect DOCX pages')
      }

      return count
    } finally {
      container.remove()
    }
  }

  if (['jpg', 'jpeg', 'png', 'webp'].includes(extension)) {
    return 1
  }

  throw new Error('Unsupported file format')
}

/* Slide-to-confirm interaction */
function SlideToConfirm({
  onConfirm,
  disabled = false
}: {
  onConfirm: () => void
  disabled?: boolean
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const pointerRef = useRef<number | null>(null)
  const positionRef = useRef(0)
  const draggingRef = useRef(false)

  const [position, setPosition] = useState(0)
  const [completed, setCompleted] = useState(false)

  const updatePosition = (next: number) => {
    const clamped = Math.max(0, Math.min(100, next))
    positionRef.current = clamped
    setPosition(clamped)
  }

  const getPosition = (clientX: number) => {
    const track = trackRef.current
    if (!track) return 0

    const rect = track.getBoundingClientRect()
    const thumbSize = 48
    const usableWidth = rect.width - thumbSize

    if (usableWidth <= 0) return 0

    return ((clientX - rect.left - thumbSize / 2) / usableWidth) * 100
  }

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || completed) return

    pointerRef.current = event.pointerId
    draggingRef.current = true
    event.currentTarget.setPointerCapture(event.pointerId)

    updatePosition(getPosition(event.clientX))
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || pointerRef.current !== event.pointerId) return

    updatePosition(getPosition(event.clientX))
  }

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || pointerRef.current !== event.pointerId) return

    draggingRef.current = false
    pointerRef.current = null

    if (positionRef.current >= 88) {
      updatePosition(100)
      setCompleted(true)
      onConfirm()
    } else {
      updatePosition(0)
    }
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled || completed) return

    if (event.key === 'ArrowRight') {
      event.preventDefault()
      updatePosition(Math.min(100, positionRef.current + 20))
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      updatePosition(Math.max(0, positionRef.current - 20))
    }

    if (event.key === 'Enter' && positionRef.current >= 80) {
      setCompleted(true)
      updatePosition(100)
      onConfirm()
    }
  }

  return (
    <div
      ref={trackRef}
      className={`slide-confirm ${disabled ? 'is-disabled' : ''} ${completed ? 'is-completed' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      role="slider"
      tabIndex={disabled || completed ? -1 : 0}
      aria-label="Slide to confirm payment details"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(position)}
      aria-disabled={disabled}
    >
      <div
        className="slide-confirm-progress"
        style={{ width: `calc(${position}% + 24px)` }}
      />

      <span className="slide-confirm-label">
        {completed
          ? 'Details submitted'
          : disabled
            ? 'Enter transaction ID first'
            : 'Slide to confirm your payment'}
      </span>

      <span
        className="slide-confirm-thumb"
        style={{ left: `calc(${position}% - ${position * 0.48}px)` }}
      >
        {completed ? <Check size={20} /> : <ArrowRight size={20} />}
      </span>
    </div>
  )
}

/* Split-flap display */
function SplitFlapText({ text }: { text: string }) {
  return (
    <div className="split-flap" aria-label={text}>
      {Array.from(text).map((character, index) => (
        <span
          className={`split-flap-tile ${character === ' ' ? 'space' : ''}`}
          key={`${character}-${index}`}
          style={{ animationDelay: `${index * 65}ms` }}
          aria-hidden="true"
        >
          {character === ' ' ? '\u00A0' : character}
        </span>
      ))}
    </div>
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

  const [toast, setToast] = useState<{
    type: ToastType
    message: string
  } | null>(null)

  const [cardFlipped, setCardFlipped] = useState(false)
  const [transactionId, setTransactionId] = useState('')
  const [paymentSubmitted, setPaymentSubmitted] = useState(false)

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

  const upiLink = useMemo(() => {
    const params = new URLSearchParams({
      pa: UPI_ID,
      pn: 'PrintEase',
      am: total.toFixed(2),
      cu: 'INR',
      tn: 'PrintEase Print Order'
    })

    return `upi://pay?${params.toString()}`
  }, [total])

  const qrImage = useMemo(
    () =>
      `https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=12&data=${encodeURIComponent(upiLink)}`,
    [upiLink]
  )

  useEffect(() => {
    if (!toast) return

    const timer = window.setTimeout(() => {
      setToast(null)
    }, toast.type === 'loading' ? 10000 : 3500)

    return () => window.clearTimeout(timer)
  }, [toast])

  const pickFile = async (picked?: File) => {
    if (!picked) return

    const currentRequest = ++uploadRequest.current
    const extension = getExtension(picked)

    const allowed = ['pdf', 'docx', 'jpg', 'jpeg', 'png', 'webp']

    if (!allowed.includes(extension)) {
      setError('Unsupported file. Upload PDF, DOCX, JPG, PNG or WEBP.')
      setToast({ type: 'error', message: 'Unsupported file format' })
      return
    }

    if (picked.size > 20 * 1024 * 1024) {
      setError('File must be smaller than 20 MB.')
      setToast({ type: 'error', message: 'File exceeds 20 MB' })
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
    setToast({ type: 'loading', message: 'Reading your document...' })

    try {
      const detectedCount = await detectPages(picked)

      if (currentRequest !== uploadRequest.current) return

      setFile(picked)
      setPages(detectedCount)

      if (extension === 'docx') {
        setPageNote('DOCX page count is estimated from browser rendering.')
      } else if (extension === 'pdf') {
        setPageNote('PDF page count detected from the original document.')
      } else {
        setPageNote('Image file counted as one page.')
      }

      setToast({ type: 'success', message: 'Document ready for printing' })
    } catch {
      if (currentRequest === uploadRequest.current) {
        setError('Could not read this document. Please try another file.')
        setToast({ type: 'error', message: 'Could not read document' })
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
    setCopies(current => Math.max(1, Math.min(99, current + delta)))
  }

  const submitPayment = () => {
    if (transactionId.trim().length < 6) {
      setError('Enter a valid transaction ID or UTR after paying.')
      setToast({ type: 'error', message: 'Transaction ID is required' })
      return
    }

    setPaymentSubmitted(true)
    setError('')
    setToast({
      type: 'success',
      message: 'Payment details submitted for verification'
    })
  }

  const newOrder = () => {
    removeFile()
    setStep(0)
    setMode('bw')
    setSides('single')
    setCopies(1)
    setFinish('none')
    setCardFlipped(false)
    setTransactionId('')
    setPaymentSubmitted(false)
    setToast(null)
  }

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(UPI_ID)
      setToast({ type: 'success', message: 'UPI ID copied' })
    } catch {
      setToast({ type: 'error', message: 'Could not copy UPI ID' })
    }
  }

  return (
    <main className="site-shell">
      <header className="topbar">
        <a className="brand" href="#">
          <span className="brand-icon">
            <Printer size={19} />
          </span>
          <span>PrintEase</span>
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
        {['Upload', 'Print setup', 'Finishing', 'Payment'].map(
          (label, index) => (
            <div
              className={`progress-step ${
                step >= index ? 'active' : ''
              } ${step === index ? 'current' : ''}`}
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
        {step === 0 && (
          <div className="step-content step-enter" key="upload">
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
                className={`upload-zone ${isReading ? 'uploading' : ''}`}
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
                  {isReading ? 'Reading your document...' : 'Choose a file to upload'}
                </strong>

                <span>
                  {isReading
                    ? 'Please wait while we detect the pages.'
                    : 'or drag and drop it here'}
                </span>

                <small>PDF, DOCX, JPG, PNG, WEBP · Maximum 20 MB</small>
              </button>
            ) : (
              <div className="file-row">
                <span className="file-icon">
                  {['jpg', 'jpeg', 'png', 'webp'].includes(getExtension(file)) ? (
                    <ImageIcon />
                  ) : (
                    <FileText />
                  )}
                </span>

                <div className="file-meta">
                  <strong>{file.name}</strong>
                  <small>{(file.size / 1024 / 1024).toFixed(2)} MB</small>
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

        {step === 1 && (
          <div className="step-content step-enter" key="settings">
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
                <strong>{pages} {pages === 1 ? 'Page' : 'Pages'}</strong>
              </div>
              <Check className="detected-check" size={18} />
            </div>

            {pageNote && <p className="page-note">{pageNote}</p>}

            <label className="field-title">PRINT COLOUR</label>

            <div className="choice-grid two">
              <button
                type="button"
                className={`choice-card ${mode === 'bw' ? 'selected' : ''}`}
                onClick={() => setMode('bw')}
              >
                <span className="choice-symbol monochrome">B/W</span>
                <span>
                  <b>Black &amp; white</b>
                  <small>₹2 per page</small>
                </span>
                <i className="radio-dot" />
              </button>

              <button
                type="button"
                className={`choice-card ${mode === 'colour' ? 'selected' : ''}`}
                onClick={() => setMode('colour')}
              >
                <span className="choice-symbol colour-symbol">
                  <i /><i /><i />
                </span>
                <span>
                  <b>Colour</b>
                  <small>₹10 per page</small>
                </span>
                <i className="radio-dot" />
              </button>
            </div>

            <label className="field-title spaced">PRINT SIDES</label>

            <div className="choice-grid two">
              <button
                type="button"
                className={`choice-card ${sides === 'single' ? 'selected' : ''}`}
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
                className={`choice-card ${sides === 'double' ? 'selected' : ''}`}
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
                <p className="copies-help">Number of sets to print</p>
              </div>

              <div className="stepper">
                <button type="button" onClick={() => updateCopies(-1)} aria-label="Decrease copies">
                  <Minus size={15} />
                </button>
                <strong>{copies}</strong>
                <button type="button" onClick={() => updateCopies(1)} aria-label="Increase copies">
                  <Plus size={15} />
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="step-content step-enter" key="finishing">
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
                className={`finish-option ${finish === 'none' ? 'selected' : ''}`}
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
                className={`finish-option ${finish === 'lamination' ? 'selected' : ''}`}
                onClick={() => setFinish('lamination')}
              >
                <span className="finish-illustration"><Layers size={22} /></span>
                <span>
                  <b>Lamination</b>
                  <small>Protective document finish</small>
                </span>
                <strong>₹20 / copy</strong>
                <i className="radio-dot" />
              </button>

              <button
                type="button"
                className={`finish-option ${finish === 'spiral' ? 'selected' : ''}`}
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

        {step === 3 && (
          <div className="step-content step-enter" key="payment">
            <div className="section-heading">
              <div>
                <span className="eyebrow">STEP 04</span>
                <h2>{paymentSubmitted ? 'Payment details submitted' : 'Review and pay'}</h2>
              </div>
              {paymentSubmitted ? (
                <ShieldCheck className="heading-icon" />
              ) : (
                <CreditCard className="heading-icon" />
              )}
            </div>

            <p className="supporting">
              {paymentSubmitted
                ? 'Your payment details have been submitted to the shop.'
                : 'Review your bill and scan the QR code to pay.'}
            </p>

            <div className="summary-file">
              <FileText />
              <div>
                <b>{file?.name}</b>
                <small>{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : ''}</small>
              </div>
            </div>

            <div className="summary-lines">
              <div>
                <span>Print type</span>
                <b>{mode === 'bw' ? 'Black & white' : 'Colour'}</b>
              </div>
              <div>
                <span>Print sides</span>
                <b>{sides === 'single' ? 'Single-sided' : 'Double-sided'}</b>
              </div>
              <div>
                <span>Pages</span>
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
              <span>Total to pay</span>
              <strong>{money(total)}</strong>
            </div>

            {!paymentSubmitted ? (
              <>
                <div className="payment-card-wrap">
                  <div
                    className={`payment-flip-card ${cardFlipped ? 'flipped' : ''}`}
                  >
                    <div className="payment-card-face payment-card-front">
                      <div className="payment-card-top">
                        <span>PRINT EASE / PAYMENT</span>
                        <CreditCard size={22} />
                      </div>

                      <div className="payment-card-amount">
                        <small>AMOUNT DUE</small>
                        <strong>{money(total)}</strong>
                      </div>

                      <div className="payment-card-bottom">
                        <span>UPI PAYMENT</span>
                        <span>INR · INDIA</span>
                      </div>

                      <button
                        type="button"
                        className="flip-card-action"
                        onClick={() => setCardFlipped(true)}
                      >
                        Show payment QR <RotateCw size={14} />
                      </button>
                    </div>

                    <div className="payment-card-face payment-card-back">
                      <div className="payment-card-top">
                        <span>SCAN TO PAY</span>
                        <span className="upi-mark">UPI</span>
                      </div>

                      <img
                        className="payment-qr"
                        src={qrImage}
                        alt="UPI payment QR code"
                      />

                      <div className="payment-card-back-bottom">
                        <span>{money(total)}</span>
                        <button
                          type="button"
                          onClick={() => setCardFlipped(false)}
                        >
                          Flip back <RotateCw size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="upi-details">
                  <div>
                    <small>PAY TO UPI ID</small>
                    <strong>{UPI_ID}</strong>
                  </div>
                  <button type="button" onClick={() => void copyUpi()} aria-label="Copy UPI ID">
                    <Copy size={15} /> Copy
                  </button>
                </div>

                <a className="open-upi-link" href={upiLink}>
                  <Smartphone size={16} />
                  Open UPI app on this device
                  <ArrowRight size={15} />
                </a>

                <p className="payment-instruction">
                  Scan the QR code, complete the payment, then enter the
                  transaction ID shown by your UPI app.
                </p>

                <label className="field-title transaction-label">
                  TRANSACTION ID / UTR
                </label>

                <input
                  className="transaction-input"
                  type="text"
                  value={transactionId}
                  onChange={event => setTransactionId(event.target.value)}
                  placeholder="Enter payment reference after paying"
                  maxLength={40}
                  autoComplete="off"
                />

                <div className="payment-slider-block">
                  <div className="payment-slider-label">
                    <span>Confirm your payment</span>
                    <span>SLIDE</span>
                  </div>

                  <SlideToConfirm
                    onConfirm={submitPayment}
                    disabled={transactionId.trim().length < 6}
                  />

                  <p>
                    Slide the control fully to submit your transaction details.
                  </p>
                </div>

                <p className="payment-disclaimer">
                  This demo does not verify bank transactions. The shop must
                  verify the transaction ID before marking the order as paid.
                </p>
              </>
            ) : (
              <div className="payment-pending">
                <div className="pending-icon">
                  <ShieldCheck size={28} />
                </div>

                <span className="pending-status">DETAILS SUBMITTED</span>

                <SplitFlapText text="PAYMENT RECEIVED" />

                <h3>Verification pending</h3>

                <p>
                  Your transaction reference has been submitted for the shop
                  to verify.
                </p>

                <div className="pending-reference">
                  <small>TRANSACTION ID / UTR</small>
                  <strong>{transactionId}</strong>
                </div>

                <div className="pending-total">
                  <span>Order amount</span>
                  <strong>{money(total)}</strong>
                </div>

                <p className="payment-disclaimer">
                  This is a submission acknowledgment, not a verified payment
                  receipt. The shop must verify the payment before processing
                  your order.
                </p>
              </div>
            )}
          </div>
        )}

        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}

        <div className="card-actions">
          {step > 0 && !paymentSubmitted ? (
            <button type="button" className="back-button" onClick={back}>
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
          ) : paymentSubmitted ? (
            <button type="button" className="next-button" onClick={newOrder}>
              New order <ArrowRight size={16} />
            </button>
          ) : null}
        </div>
      </section>

      <footer>
        <span className="footer-brand">PrintEase</span>
        <span>Document printing made simpler</span>
      </footer>

      {toast && (
        <div className={`promise-toast toast-${toast.type}`} role="status">
          <span className="toast-icon">
            {toast.type === 'loading' ? (
              <LoaderCircle className="spin" size={18} />
            ) : toast.type === 'success' ? (
              <Check size={18} />
            ) : (
              <X size={18} />
            )}
          </span>
          <span>{toast.message}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification">
            <X size={15} />
          </button>
        </div>
      )}
    </main>
  )
}
