import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { api } from '../api'
import { Field } from './fields'
import { useStore } from '../store'

export default function Crud({ resource, title, fields, columns, blank, hint, onChange, canAdd = true, extra }) {
  const [rows, setRows] = useState(null)
  const [form, setForm] = useState(null)
  const [error, setError] = useState('')
  const [options, setOptions] = useState({})
  const { notify } = useStore()
  const load = useCallback(() => api(`/admin/${resource}/`).then(setRows).catch((e) => setError(e.message)), [resource])
  useEffect(() => {
    load()
    fields.filter((f) => f.type === 'fk').forEach((f) =>
      api(`/admin/${f.resource}/`).then((list) => setOptions((o) => ({ ...o, [f.key]: list }))))
  }, [load]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await api(form.id ? `/admin/${resource}/${form.id}/` : `/admin/${resource}/`, { method: form.id ? 'PUT' : 'POST', body: form })
      setForm(null)
      notify('Saved')
      await load()
      onChange?.()
    } catch (err) { setError(err.message) }
  }
  const toggle = async (row, key) => {
    try { await api(`/admin/${resource}/${row.id}/`, { method: 'PATCH', body: { [key]: !row[key] } }); notify('Saved'); await load(); onChange?.() } catch (err) { notify(err.message, 'error') }
  }
  const remove = async (row) => {
    if (!window.confirm(`Delete "${row.name || row.title || row.code || row.label || 'this item'}"? This cannot be undone.`)) return
    try { await api(`/admin/${resource}/${row.id}/`, { method: 'DELETE' }); notify('Deleted'); await load(); onChange?.() } catch (err) { notify(err.message, 'error') }
  }

  return (
    <div>
      <div className="admin-head">
        <h2>{title}</h2>
        {extra}
        {canAdd && <button className="btn small" onClick={() => setForm({ ...blank })}>+ Add new</button>}
      </div>
      {hint && <p className="muted small">{hint}</p>}
      {error && !form && <p className="warn">{error}</p>}
      <AnimatePresence>
        {form && (
          <motion.form className="panel admin-form" onSubmit={save} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <h3>{form.id ? 'Edit' : 'New'} {title.replace(/s$/, '').toLowerCase()}</h3>
            <div className="form-grid">
              {fields.map((f) => (
                <label key={f.key} className={['textarea', 'json', 'images', 'image'].includes(f.type) ? 'wide' : ''}>
                  <span>{f.label}{f.help && <small> – {f.help}</small>}</span>
                  <Field f={f} value={form[f.key]} options={options[f.key]} onChange={(k, v) => setForm((x) => ({ ...x, [k]: v }))} />
                </label>
              ))}
            </div>
            {error && <p className="warn">{error}</p>}
            <div className="row-btns"><button className="btn small">Save</button><button type="button" className="linkish" onClick={() => setForm(null)}>Cancel</button></div>
          </motion.form>
        )}
      </AnimatePresence>
      {!rows ? <div className="loader" /> : (
        <div className="scroll">
          <table>
            <thead><tr>{columns.map((c) => <th key={c.label}>{c.label}</th>)}<th /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  {columns.map((c) => <td key={c.label}>{c.toggle
                    ? <button className="btn small ghost" onClick={() => toggle(r, c.toggle)}>{r[c.toggle] ? c.on : c.off}</button>
                    : c.render ? c.render(r, options) : String(r[c.key] ?? '')}</td>)}
                  <td className="actions">
                    <button className="linkish" onClick={() => { setForm({ ...r }); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Edit</button>
                    <button className="linkish danger" onClick={() => remove(r)}>Delete</button>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={columns.length + 1} className="muted">Nothing here yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
