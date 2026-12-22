import { useMemo, useRef, useState } from 'react'
import {
  ArrowRight, Check, ChevronDown, FileText, FileImage, Files,
  Layers3, ShieldCheck, UploadCloud, X, Printer, Sparkles
} from 'lucide-react'

type PrintMode = 'bw' | 'colour' | 'glossy'
type Finish = 'none' | 'lamination' | 'spiral'

const rates: Record<PrintMode, number> = { bw: 2, colour: 10, glossy: 20 }
const formatINR = (amount: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)

function App() {
  const fileInput = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [pages, setPages] = useState(10)
  const [copies, setCopies] = useState(1)
  const [mode, setMode] = useState<PrintMode>('bw')
  const [duplex, setDuplex] = useState(false)
  const [finish, setFinish] = useState<Finish>('none')
  const [notice, setNotice] = useState('')

  const total = useMemo(() => {
    const printCost = Math.max(1, pages) * Math.max(1, copies) * rates[mode]
    const finishingCost = finish === 'lamination' ? 20 : finish === 'spiral' ? 25 : 0
    return printCost + finishingCost
  }, [pages, copies, mode, finish])

  const handleFile = (selected?: File) => {
    if (!selected) return
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
    if (!allowed.includes(selected.type)) {
      setNotice('Please choose a PDF, JPG, PNG, or WEBP file.')
      return
    }
    if (selected.size > 20 * 1024 * 1024) {
      setNotice('File is larger than 20 MB. Choose a smaller file.')
      return
    }
    setFile(selected)
    setNotice('')
  }

  const placeOrder = () => {
    setNotice('This is a front-end demo. Online upload, payment verification, and shop order management are not connected yet.')
  }

  return (
    <main className="site-shell">
      <nav className="topbar">
        <a className="brand" href="#" aria-label="PrintEase home">
          <span className="brand-mark"><Printer size={19} strokeWidth={2.2} /></span>
          <span>print<span className="brand-light">ease</span><i>.</i></span>
        </a>
        <div className="nav-right">
          <span className="nav-status"><span className="status-dot" /> Print desk ordering</span>
          <a className="nav-help" href="#how-it-works">How it works <ArrowRight size={14} /></a>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> YOUR LOCAL PRINT DESK, REIMAGINED</div>
          <h1>Print it.<br /><em>Pick it up.</em></h1>
          <p className="hero-description">Skip the back-and-forth. Set up your print order in a few simple steps, then collect it at the counter.</p>
          <div className="hero-points">
            <span><Check size={15} /> Clear pricing</span>
            <span><Check size={15} /> Easy options</span>
            <span><Check size={15} /> Quick pickup</span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="paper paper-back"><span /><span /><span /></div>
          <div className="paper paper-front">
            <div className="paper-top"><span className="paper-logo">p.</span><span className="paper-tag">PRINT<br />READY</span></div>
            <div className="paper-heading">Your ideas,<br /><i>on paper.</i></div>
            <div className="paper-lines"><span /><span /><span /><span /></div>
            <div className="paper-bottom"><span>DOCUMENT / 001</span><span>2026</span></div>
          </div>
          <div className="art-stamp"><Sparkles size={15} /> MADE SIMPLE</div>
        </div>
      </section>

      <section className="order-section" id="order">
        <div className="section-heading">
          <div><div className="eyebrow"><span className="eyebrow-line" /> START YOUR ORDER</div><h2>Let's get it <em>printed.</em></h2></div>
          <div className="step-label"><span>01</span> / 03 <span className="step-caption">ORDER DETAILS</span></div>
        </div>

        <div className="order-layout">
          <div className="form-column">
            <section className="form-card upload-card">
              <div className="card-heading"><div className="number">01</div><div><h3>Upload your file</h3><p>Choose the document or image you want printed.</p></div></div>
              {!file ? (
                <button className="upload-zone" onClick={() => fileInput.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); handleFile(e.dataTransfer.files?.[0]) }}>
                  <span className="upload-icon"><UploadCloud size={23} /></span>
                  <strong>Drop your file here, or <u>browse</u></strong>
                  <small>PDF, JPG, PNG or WEBP · Max 20 MB</small>
                </button>
              ) : (
                <div className="file-selected">
                  <span className="file-icon">{file.type === 'application/pdf' ? <FileText /> : <FileImage />}</span>
                  <div className="file-meta"><strong>{file.name}</strong><small>{(file.size / 1024 / 1024).toFixed(2)} MB · Ready to configure</small></div>
                  <button className="icon-button" aria-label="Remove file" onClick={() => setFile(null)}><X size={18} /></button>
                </div>
              )}
              <input ref={fileInput} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" hidden onChange={e => handleFile(e.target.files?.[0])} />
            </section>

            <section className="form-card">
              <div className="card-heading"><div className="number">02</div><div><h3>Print preferences</h3><p>Choose how you'd like your pages to look.</p></div></div>
              <div className="field-label">PRINT TYPE</div>
              <div className="choice-grid">
                <button className={`choice ${mode === 'bw' ? 'active' : ''}`} onClick={() => setMode('bw')}><span className="choice-symbol bw-symbol">B<span>/</span>W</span><span className="choice-text"><strong>Black & white</strong><small>₹2 <i>/ printed side</i></small></span>{mode === 'bw' && <span className="selected-check"><Check size={12} /></span>}</button>
                <button className={`choice ${mode === 'colour' ? 'active' : ''}`} onClick={() => setMode('colour')}><span className="choice-symbol colour-symbol"><span /><span /><span /></span><span className="choice-text"><strong>Colour</strong><small>₹10 <i>/ printed side</i></small></span>{mode === 'colour' && <span className="selected-check"><Check size={12} /></span>}</button>
                <button className={`choice ${mode === 'glossy' ? 'active' : ''}`} onClick={() => setMode('glossy')}><span className="choice-symbol glossy-symbol"><Sparkles size={20} /></span><span className="choice-text"><strong>Glossy</strong><small>₹20 <i>/ side · provisional</i></small></span>{mode === 'glossy' && <span className="selected-check"><Check size={12} /></span>}</button>
              </div>

              <div className="form-divider" />
              <div className="field-row">
                <label className="field-block"><span className="field-label">NUMBER OF PAGES</span><span className="stepper"><button onClick={() => setPages(v => Math.max(1, v - 1))} aria-label="Decrease pages">−</button><input type="number" min="1" value={pages} onChange={e => setPages(Math.max(1, Number(e.target.value) || 1))} /><button onClick={() => setPages(v => v + 1)} aria-label="Increase pages">+</button></span></label>
                <label className="field-block"><span className="field-label">COPIES</span><span className="stepper"><button onClick={() => setCopies(v => Math.max(1, v - 1))} aria-label="Decrease copies">−</button><input type="number" min="1" value={copies} onChange={e => setCopies(Math.max(1, Number(e.target.value) || 1))} /><button onClick={() => setCopies(v => Math.min(99, v + 1))} aria-label="Increase copies">+</button></span></label>
              </div>
              <div className="duplex-row"><div><strong>Double-sided printing</strong><small>Print on both sides of each sheet where possible.</small></div><button className={`toggle ${duplex ? 'on' : ''}`} role="switch" aria-checked={duplex} onClick={() => setDuplex(v => !v)}><span /></button></div>
              <div className="form-divider" />
              <div className="field-label">FINISHING (OPTIONAL)</div>
              <div className="finish-list">
                <button className={`finish-option ${finish === 'none' ? 'active' : ''}`} onClick={() => setFinish('none')}><span className="finish-icon"><Files size={18} /></span><span><strong>No finishing</strong><small>Standard loose sheets</small></span><span className="finish-price">₹0</span>{finish === 'none' && <Check size={15} className="finish-check" />}</button>
                <button className={`finish-option ${finish === 'lamination' ? 'active' : ''}`} onClick={() => setFinish('lamination')}><span className="finish-icon"><ShieldCheck size={18} /></span><span><strong>Lamination</strong><small>Protective finish</small></span><span className="finish-price">+₹20</span>{finish === 'lamination' && <Check size={15} className="finish-check" />}</button>
                <button className={`finish-option ${finish === 'spiral' ? 'active' : ''}`} onClick={() => setFinish('spiral')}><span className="finish-icon"><Layers3 size={18} /></span><span><strong>Spiral binding</strong><small>Neat, bound document</small></span><span className="finish-price">+₹25</span>{finish === 'spiral' && <Check size={15} className="finish-check" />}</button>
              </div>
            </section>
          </div>

          <aside className="summary-column">
            <div className="summary-card">
              <div className="summary-top"><span>YOUR ESTIMATE</span><span className="estimate-dot" /></div>
              <div className="total-price">{formatINR(total)}</div>
              <p className="estimate-note">Estimated total · final amount confirmed by the shop</p>
              <div className="summary-rule" />
              <div className="summary-line"><span>Print type</span><strong>{mode === 'bw' ? 'Black & white' : mode === 'colour' ? 'Colour' : 'Glossy'}</strong></div>
              <div className="summary-line"><span>Pages × copies</span><strong>{pages} × {copies}</strong></div>
              <div className="summary-line"><span>Print rate</span><strong>{formatINR(rates[mode])} / side</strong></div>
              <div className="summary-line"><span>Sides</span><strong>{duplex ? 'Double-sided' : 'Single-sided'}</strong></div>
              <div className="summary-line"><span>Finishing</span><strong>{finish === 'none' ? 'None' : finish === 'lamination' ? 'Lamination' : 'Spiral binding'}</strong></div>
              <div className="summary-rule" />
              <div className="summary-line total-line"><span>Estimated total</span><strong>{formatINR(total)}</strong></div>
              <button className="primary-button" onClick={placeOrder}>Continue to order <ArrowRight size={17} /></button>
              {notice && <div className="notice" role="status">{notice}</div>}
              <div className="secure-note"><ShieldCheck size={15} /> Demo only — no file is sent or payment collected.</div>
            </div>
            <div className="help-card"><span className="help-icon"><Printer size={18} /></span><div><strong>Need help with your order?</strong><p>Ask the shop team before submitting your print preferences.</p></div><ChevronDown size={16} className="help-arrow" /></div>
          </aside>
        </div>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="eyebrow"><span className="eyebrow-line" /> SIMPLE FROM START TO FINISH</div>
        <h2>Three steps. <em>That's it.</em></h2>
        <div className="how-grid">
          <div className="how-item"><span>01</span><UploadCloud size={22} /><h3>Upload</h3><p>Add your document and choose the print settings you need.</p></div>
          <div className="how-item"><span>02</span><Files size={22} /><h3>Confirm</h3><p>Review the order details and estimated cost before proceeding.</p></div>
          <div className="how-item"><span>03</span><Printer size={22} /><h3>Collect</h3><p>Once the shop confirms your order, collect it from the counter.</p></div>
        </div>
      </section>

      <footer><a className="brand footer-brand" href="#"><span className="brand-mark"><Printer size={17} /></span><span>print<span className="brand-light">ease</span><i>.</i></span></a><span>Printing, made a little simpler.</span><span>© 2026 PrintEase</span></footer>
    </main>
  )
}

export default App
