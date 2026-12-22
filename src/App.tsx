import { useMemo, useRef, useState } from 'react'
import {
  ArrowRight, Check, FileImage, FileText, Layers3, Minus, Plus,
  Printer, ShieldCheck, Upload, X
} from 'lucide-react'

type PrintMode = 'bw' | 'colour' | 'glossy'
type Finish = 'none' | 'lamination' | 'spiral'

const rates: Record<PrintMode, number> = { bw: 2, colour: 10, glossy: 20 }
const money = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value)

export default function App() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [pages, setPages] = useState(10)
  const [copies, setCopies] = useState(1)
  const [mode, setMode] = useState<PrintMode>('bw')
  const [doubleSided, setDoubleSided] = useState(false)
  const [finish, setFinish] = useState<Finish>('none')
  const [message, setMessage] = useState('')

  const total = useMemo(() => {
    const print = pages * copies * rates[mode]
    const finishing = finish === 'lamination' ? 20 : finish === 'spiral' ? 25 : 0
    return print + finishing
  }, [pages, copies, mode, finish])

  const chooseFile = (picked?: File) => {
    if (!picked) return
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
    if (!allowed.includes(picked.type)) {
      setMessage('Choose a PDF, JPG, PNG, or WEBP file.')
      return
    }
    if (picked.size > 20 * 1024 * 1024) {
      setMessage('File size must be 20 MB or less.')
      return
    }
    setFile(picked)
    setMessage('')
  }

  const updateCount = (setter: (value: number) => void, current: number, delta: number, max = 999) =>
    setter(Math.min(max, Math.max(1, current + delta)))

  return (
    <main className="app">
      <header className="header">
        <a className="wordmark" href="#" aria-label="PrintEase">
          <span className="logo-icon"><Printer size={17} strokeWidth={1.8} /></span>
          <span>print<span>ease</span></span>
        </a>
        <div className="header-meta"><span className="live-dot" /> PRINT ORDER</div>
      </header>

      <section className="intro">
        <div>
          <p className="kicker">PRINT DESK / ONLINE ORDER</p>
          <h1>Good prints.<br /><span>Less waiting.</span></h1>
        </div>
        <p className="intro-note">Set your print preferences and get an estimate before you reach the counter.</p>
      </section>

      <section className="workspace" aria-label="Print order form">
        <div className="form-area">
          <section className="panel file-panel">
            <div className="panel-heading">
              <div><span className="step">01</span><h2>Your file</h2></div>
              <span className="subtle">PDF or image</span>
            </div>

            {!file ? (
              <button className="dropzone" onClick={() => inputRef.current?.click()}
                onDragOver={e => e.preventDefault()}
                onDrop={e => { e.preventDefault(); chooseFile(e.dataTransfer.files?.[0]) }}>
                <span className="upload-mark"><Upload size={19} strokeWidth={1.8} /></span>
                <span className="drop-title">Choose a file <span>or drop it here</span></span>
                <span className="drop-caption">PDF, JPG, PNG, WEBP · Up to 20 MB</span>
              </button>
            ) : (
              <div className="selected-file">
                <span className="file-type">{file.type === 'application/pdf' ? <FileText size={19} /> : <FileImage size={19} />}</span>
                <span className="file-details"><strong>{file.name}</strong><small>{(file.size / 1024 / 1024).toFixed(2)} MB</small></span>
                <button className="remove-file" aria-label="Remove file" onClick={() => setFile(null)}><X size={17} /></button>
              </div>
            )}
            <input ref={inputRef} hidden type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
              onChange={e => chooseFile(e.target.files?.[0])} />
          </section>

          <section className="panel">
            <div className="panel-heading">
              <div><span className="step">02</span><h2>Print settings</h2></div>
            </div>

            <div className="field-label">PRINT QUALITY</div>
            <div className="mode-grid">
              <button className={`mode-card ${mode === 'bw' ? 'chosen' : ''}`} onClick={() => setMode('bw')}>
                <span className="mode-swatch swatch-bw">B/W</span>
                <span className="mode-info"><strong>Black & white</strong><small>₹2 <i>/ side</i></small></span>
                <span className="radio">{mode === 'bw' && <span />}</span>
              </button>
              <button className={`mode-card ${mode === 'colour' ? 'chosen' : ''}`} onClick={() => setMode('colour')}>
                <span className="mode-swatch swatch-colour"><i /><i /><i /></span>
                <span className="mode-info"><strong>Colour</strong><small>₹10 <i>/ side</i></small></span>
                <span className="radio">{mode === 'colour' && <span />}</span>
              </button>
              <button className={`mode-card ${mode === 'glossy' ? 'chosen' : ''}`} onClick={() => setMode('glossy')}>
                <span className="mode-swatch swatch-glossy"><Layers3 size={18} /></span>
                <span className="mode-info"><strong>Glossy</strong><small>₹20 <i>/ side</i></small></span>
                <span className="radio">{mode === 'glossy' && <span />}</span>
              </button>
            </div>

            <div className="hairline" />
            <div className="count-grid">
              <div className="count-field">
                <span className="field-label">PAGES</span>
                <div className="counter">
                  <button aria-label="Remove one page" onClick={() => updateCount(setPages, pages, -1)}><Minus size={14} /></button>
                  <input aria-label="Number of pages" type="number" min="1" value={pages}
                    onChange={e => setPages(Math.max(1, Math.min(999, Number(e.target.value) || 1)))} />
                  <button aria-label="Add one page" onClick={() => updateCount(setPages, pages, 1)}><Plus size={14} /></button>
                </div>
              </div>
              <div className="count-field">
                <span className="field-label">COPIES</span>
                <div className="counter">
                  <button aria-label="Remove one copy" onClick={() => updateCount(setCopies, copies, -1)}><Minus size={14} /></button>
                  <input aria-label="Number of copies" type="number" min="1" value={copies}
                    onChange={e => setCopies(Math.max(1, Math.min(99, Number(e.target.value) || 1)))} />
                  <button aria-label="Add one copy" onClick={() => updateCount(setCopies, copies, 1, 99)}><Plus size={14} /></button>
                </div>
              </div>
            </div>

            <button className="duplex" role="switch" aria-checked={doubleSided} onClick={() => setDoubleSided(v => !v)}>
              <span><strong>Print on both sides</strong><small>Duplex printing</small></span>
              <span className={`switch ${doubleSided ? 'switch-on' : ''}`}><i /></span>
            </button>

            <div className="hairline" />
            <div className="field-label">FINISHING</div>
            <div className="finish-grid">
              <button className={`finish-card ${finish === 'none' ? 'finish-active' : ''}`} onClick={() => setFinish('none')}>
                <span className="finish-name">None</span><strong>₹0</strong>{finish === 'none' && <Check size={14} />}
              </button>
              <button className={`finish-card ${finish === 'lamination' ? 'finish-active' : ''}`} onClick={() => setFinish('lamination')}>
                <span className="finish-name">Lamination</span><strong>+₹20</strong>{finish === 'lamination' && <Check size={14} />}
              </button>
              <button className={`finish-card ${finish === 'spiral' ? 'finish-active' : ''}`} onClick={() => setFinish('spiral')}>
                <span className="finish-name">Spiral</span><strong>+₹25</strong>{finish === 'spiral' && <Check size={14} />}
              </button>
            </div>
          </section>
        </div>

        <aside className="estimate">
          <div className="estimate-head"><span>ORDER ESTIMATE</span><span className="estimate-indicator">LIVE</span></div>
          <div className="amount">{money(total)}</div>
          <p className="amount-caption">Estimated total</p>
          <div className="estimate-rule" />
          <div className="estimate-row"><span>Print type</span><strong>{mode === 'bw' ? 'Black & white' : mode === 'colour' ? 'Colour' : 'Glossy'}</strong></div>
          <div className="estimate-row"><span>Pages × copies</span><strong>{pages} × {copies}</strong></div>
          <div className="estimate-row"><span>Print sides</span><strong>{doubleSided ? 'Double-sided' : 'Single-sided'}</strong></div>
          <div className="estimate-row"><span>Finishing</span><strong>{finish === 'none' ? 'None' : finish === 'lamination' ? 'Lamination' : 'Spiral binding'}</strong></div>
          <div className="estimate-rule" />
          <div className="estimate-total"><span>Total</span><strong>{money(total)}</strong></div>
          <button className="continue-button" onClick={() => setMessage('Online ordering is not connected yet. Your settings are ready for the shop workflow.')}>
            Continue <ArrowRight size={16} />
          </button>
          {message && <p className="inline-message" role="status">{message}</p>}
          <p className="estimate-foot"><ShieldCheck size={14} /> No payment is taken on this page.</p>
        </aside>
      </section>

      <footer className="footer">
        <span className="footer-brand">print<span>ease</span></span>
        <span>Simple printing, made convenient.</span>
      </footer>
    </main>
  )
}
