
import { useMemo, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, Check, FileText,
  Image as ImageIcon, Layers, Printer,
  UploadCloud, X, Minus, Plus, CreditCard
} from 'lucide-react'

type Mode = 'bw' | 'colour'
type Finish = 'none' | 'lamination' | 'spiral'

const rates: Record<Mode, number> = {
  bw: 2,
  colour: 10
}

const money = (n: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(n)

export default function App() {
  const fileInput = useRef<HTMLInputElement>(null)

  const [file, setFile] = useState<File | null>(null)
  const [step, setStep] = useState(0)
  const [mode, setMode] = useState<Mode>('bw')
  const [sides, setSides] = useState<'single' | 'double'>('single')
  const [pages, setPages] = useState(1)
  const [copies, setCopies] = useState(1)
  const [finish, setFinish] = useState<Finish>('none')
  const [error, setError] = useState('')

  const total = useMemo(() => {
    const printCost = pages * copies * rates[mode]

    const finishingCost =
      finish === 'lamination' ? 20 * copies :
      finish === 'spiral' ? 25 * copies : 0

    return printCost + finishingCost
  }, [pages, copies, mode, finish])

  const pickFile = (picked?: File) => {
    if (!picked) return

    const validTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp'
    ]

    if (!validTypes.includes(picked.type)) {
      setError('Please upload PDF, JPG, PNG or WEBP.')
      return
    }

    if (picked.size > 20 * 1024 * 1024) {
      setError('File must be smaller than 20 MB.')
      return
    }

    setFile(picked)
    setError('')
  }

  const next = () => {
    if (step === 0 && !file) {
      setError('Please select a document first.')
      return
    }

    setError('')
    setStep(s => Math.min(3, s + 1))
  }

  const back = () => {
    setError('')
    setStep(s => Math.max(0, s - 1))
  }

  const updateCount = (
    setter: (v: number) => void,
    value: number,
    delta: number,
    max = 999
  ) => {
    setter(Math.max(1, Math.min(max, value + delta)))
  }

  return (
    <main className="site-shell">

      <header className="topbar">
        <a className="brand" href="#">
          <span className="brand-icon">
            <Printer size={19}/>
          </span>
          <span>Photocopy</span>
        </a>

        <span className="top-note">
          <i/> ONLINE PRINT ORDER
        </span>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">DOCUMENT PRINTING</span>
          <h1>
            Your documents.<br/>
            <em>Print-ready.</em>
          </h1>
        </div>

        <div className="hero-art">
          <div className="paper paper-back"/>
          <div className="paper paper-front">
            <span/><span/><span/><b/>
          </div>
          <div className="art-orbit">
            <Printer size={27}/>
          </div>
        </div>
      </section>

      <div className="progress-wrap">
        {['Upload', 'Print setup', 'Finishing', 'Summary'].map(
          (label, i) => (
            <div
              className={`progress-step ${step >= i ? 'active' : ''}`}
              key={label}
            >
              <span>
                {step > i ? <Check size={14}/> : i + 1}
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
              <FileText className="heading-icon"/>
            </div>

            <p className="supporting">
              Select the file you want to print.
            </p>

            {!file ? (
              <button
                className="upload-zone"
                onClick={() => fileInput.current?.click()}
                onDragOver={e => e.preventDefault()}
                onDrop={e => {
                  e.preventDefault()
                  pickFile(e.dataTransfer.files[0])
                }}
              >
                <span className="upload-icon">
                  <UploadCloud size={27}/>
                </span>

                <strong>Choose a file to upload</strong>
                <span>or drag and drop it here</span>

                <small>
                  PDF, JPG, PNG, WEBP · Maximum 20 MB
                </small>
              </button>
            ) : (
              <div className="file-row">
                <span className="file-icon">
                  {file.type === 'application/pdf'
                    ? <FileText/>
                    : <ImageIcon/>
                  }
                </span>

                <div className="file-meta">
                  <strong>{file.name}</strong>
                  <small>
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </small>
                </div>

                <button
                  className="icon-button"
                  onClick={() => setFile(null)}
                  aria-label="Remove file"
                >
                  <X size={18}/>
                </button>
              </div>
            )}

            <input
              ref={fileInput}
              hidden
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={e => pickFile(e.target.files?.[0])}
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
              <Layers className="heading-icon"/>
            </div>

            <p className="supporting">
              Choose how your document should be printed.
            </p>

            <label className="field-title">PRINT COLOUR</label>

            <div className="choice-grid two">

              <button
                className={`choice-card ${mode === 'bw' ? 'selected' : ''}`}
                onClick={() => setMode('bw')}
              >
                <span className="choice-symbol monochrome">B/W</span>
                <span>
                  <b>Black & white</b>
                  <small>₹2 per page</small>
                </span>
                <i className="radio-dot"/>
              </button>

              <button
                className={`choice-card ${mode === 'colour' ? 'selected' : ''}`}
                onClick={() => setMode('colour')}
              >
                <span className="choice-symbol colour-symbol">
                  <i/><i/><i/>
                </span>
                <span>
                  <b>Colour</b>
                  <small>₹10 per page</small>
                </span>
                <i className="radio-dot"/>
              </button>

            </div>

            <label className="field-title spaced">PRINT SIDES</label>

            <div className="choice-grid two">

              <button
                className={`choice-card ${sides === 'single' ? 'selected' : ''}`}
                onClick={() => setSides('single')}
              >
                <span className="side-icon">1</span>
                <span>
                  <b>Single-sided</b>
                  <small>Print on one side</small>
                </span>
                <i className="radio-dot"/>
              </button>

              <button
                className={`choice-card ${sides === 'double' ? 'selected' : ''}`}
                onClick={() => setSides('double')}
              >
                <span className="side-icon double">2</span>
                <span>
                  <b>Double-sided</b>
                  <small>Print on both sides</small>
                </span>
                <i className="radio-dot"/>
              </button>

            </div>

            <div className="number-fields">

              <div>
                <label className="field-title">
                  NUMBER OF PAGES
                </label>

                <div className="stepper">
                  <button
                    onClick={() => updateCount(setPages, pages, -1)}
                    aria-label="Decrease pages"
                  >
                    <Minus size={15}/>
                  </button>

                  <strong>{pages}</strong>

                  <button
                    onClick={() => updateCount(setPages, pages, 1)}
                    aria-label="Increase pages"
                  >
                    <Plus size={15}/>
                  </button>
                </div>
              </div>

              <div>
                <label className="field-title">COPIES</label>

                <div className="stepper">
                  <button
                    onClick={() => updateCount(setCopies, copies, -1, 99)}
                    aria-label="Decrease copies"
                  >
                    <Minus size={15}/>
                  </button>

                  <strong>{copies}</strong>

                  <button
                    onClick={() => updateCount(setCopies, copies, 1, 99)}
                    aria-label="Increase copies"
                  >
                    <Plus size={15}/>
                  </button>
                </div>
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
              <Layers className="heading-icon"/>
            </div>

            <p className="supporting">
              Select an additional finishing service.
            </p>

            <div className="finish-options">

              <button
                className={`finish-option ${finish === 'none' ? 'selected' : ''}`}
                onClick={() => setFinish('none')}
              >
                <span className="finish-illustration">—</span>
                <span>
                  <b>No finishing</b>
                  <small>Standard printout</small>
                </span>
                <strong>₹0</strong>
              </button>

              {pages === 1 ? (
                <button
                  className={`finish-option ${finish === 'lamination' ? 'selected' : ''}`}
                  onClick={() => setFinish('lamination')}
                >
                  <span className="finish-illustration">
                    <Layers size={22}/>
                  </span>
                  <span>
                    <b>Lamination</b>
                    <small>For a single-page document</small>
                  </span>
                  <strong>₹20</strong>
                </button>
              ) : (
                <button
                  className={`finish-option ${finish === 'spiral' ? 'selected' : ''}`}
                  onClick={() => setFinish('spiral')}
                >
                  <span className="finish-illustration">▤</span>
                  <span>
                    <b>Spiral binding</b>
                    <small>For multi-page documents</small>
                  </span>
                  <strong>₹25</strong>
                </button>
              )}

            </div>

            <p className="note">
              Finishing charges are applied per copy.
            </p>
          </div>
        )}

        {/* STEP 4: BILL */}

        {step === 3 && (
          <div className="step-content">

            <div className="section-heading">
              <div>
                <span className="eyebrow">STEP 04</span>
                <h2>Review your order</h2>
              </div>
              <Check className="heading-icon"/>
            </div>

            <p className="supporting">
              Check your order and estimated bill.
            </p>

            <div className="summary-file">
              <FileText/>

              <div>
                <b>{file?.name}</b>
                <small>
                  {file
                    ? (file.size / 1024 / 1024).toFixed(2) + ' MB'
                    : ''
                  }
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
                    : 'Double-sided'
                  }
                </b>
              </div>

              <div>
                <span>Pages × copies</span>
                <b>{pages} × {copies}</b>
              </div>

              <div>
                <span>Finishing</span>
                <b>
                  {finish === 'none'
                    ? 'None'
                    : finish === 'lamination'
                    ? 'Lamination'
                    : 'Spiral binding'
                  }
                </b>
              </div>

            </div>

            <div className="bill-total">
              <span>Estimated total</span>
              <strong>{money(total)}</strong>
            </div>

            <p className="note">
              This is a demo estimate. No payment is collected
              and no document is sent to the shop yet.
            </p>

            <button className="payment-placeholder" disabled>
              <CreditCard size={17}/>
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

          {step > 0
            ? (
              <button className="back-button" onClick={back}>
                <ArrowLeft size={16}/> Back
              </button>
            )
            : <span/>
          }

          {step < 3 ? (
            <button className="next-button" onClick={next}>
              Continue <ArrowRight size={16}/>
            </button>
          ) : (
            <button
              className="next-button"
              onClick={() => {
                setStep(0)
                setFile(null)
                setPages(1)
                setCopies(1)
                setMode('bw')
                setSides('single')
                setFinish('none')
              }}
            >
              New order <ArrowRight size={16}/>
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
