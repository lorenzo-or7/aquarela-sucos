import { useId, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Check, RotateCcw } from 'lucide-react';
import { SEGMENTS } from '../data/content';
import { FLAVORS } from '../data/flavors';
import { asset } from '../lib/assets';
import { usePageMeta } from '../lib/router';
import { DemoTag } from '../components/ui/Pigment';
import { PageHeader } from './PageHeader';

interface Form { business: string; segment: string; city: string; name: string; email: string; interest: string[]; volume: string; note: string }
const EMPTY: Form = { business: '', segment: '', city: '', name: '', email: '', interest: [], volume: '', note: '' };
const STEPS = ['Seu negócio', 'Contato', 'Interesse'];
const VOLUMES = ['Até 5 caixas por mês', '6 a 20 caixas', 'Mais de 20 caixas', 'Ainda não sei'];
const emailOk = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());

/** Revendedores: segmentos e formulário em 3 etapas, com validação local. Nada é enviado ou armazenado. */
export default function Resellers() {
  usePageMeta('Revendedores', 'Leve mais cor ao seu negócio: cafeterias, empórios, hotéis, restaurantes e distribuidores.');
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [done, setDone] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const uid = useId();
  const id = (k: string) => `${uid}-${k}`;

  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); };
  const validate = (s: number) => {
    const e: Partial<Record<keyof Form, string>> = {};
    if (s === 0) {
      if (form.business.trim().length < 2) e.business = 'Informe o nome do estabelecimento.';
      if (!form.segment) e.segment = 'Escolha um segmento.';
      if (form.city.trim().length < 2) e.city = 'Informe a cidade.';
    }
    if (s === 1) {
      if (form.name.trim().length < 2) e.name = 'Informe seu nome.';
      if (!emailOk(form.email)) e.email = 'Use um e-mail no formato nome@dominio.com.';
    }
    if (s === 2 && !form.interest.length) e.interest = 'Escolha ao menos um sabor.';
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) requestAnimationFrame(() => (box.current?.querySelector<HTMLElement>(`[name="${first}"]`))?.focus());
    return !first;
  };
  const focusTop = () => requestAnimationFrame(() => box.current?.querySelector<HTMLElement>('.rs-step-title')?.focus());
  const next = () => { if (validate(step)) { setStep((s) => s + 1); focusTop(); } };
  const back = () => { setStep((s) => s - 1); focusTop(); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (step < 2) return next();
    if (!validate(2)) return;
    setDone(true);
    requestAnimationFrame(() => box.current?.querySelector<HTMLElement>('.rs-done h3')?.focus());
  };
  const reset = () => { setForm(EMPTY); setStep(0); setDone(false); setErrors({}); };
  const err = (k: keyof Form) => errors[k] ? <p className="field-error" id={id(`${k}-e`)}>{errors[k]}</p> : null;
  const a11y = (k: keyof Form) => ({ name: k, id: id(k), 'aria-invalid': !!errors[k] || undefined, 'aria-describedby': errors[k] ? id(`${k}-e`) : undefined });

  return (
    <div className="page resellers-page">
      <PageHeader eyebrow="Revendedores" title={<>Leve mais cor<br />ao seu negócio.</>} lead="Seis rótulos ilustrados, uma garrafa só. Uma linha fácil de expor, de explicar e de combinar." tint="#C9D8B6" tint2="#F4E3A3" n={6} />

      <section className="container" aria-labelledby="seg-title">
        <h2 id="seg-title" className="display-md">Para quem é</h2>
        <ul className="segments">
          {SEGMENTS.map((s, k) => (
            <li key={s.title} style={{ '--c': FLAVORS[k].colors.pig[0], '--mask': `url(${asset(`assets/tex/pigment-${k + 1}.webp`)})` } as CSSProperties}>
              <span className="segments__dot" aria-hidden="true" />
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="container rs" aria-labelledby="rs-title">
        <div className="rs-side">
          <h2 id="rs-title" className="display-md">Conte sobre o seu negócio</h2>
          <p className="lead">Três etapas rápidas. Nesta versão de demonstração, o formulário só é validado aqui no navegador.</p>
          <ol className="rs-steps-list">
            {STEPS.map((s, k) => <li key={s} className={k === step && !done ? 'is-current' : k < step || done ? 'is-done' : ''}><span>{k < step || done ? <Check size={14} aria-hidden="true" /> : k + 1}</span>{s}</li>)}
          </ol>
          <DemoTag>Formulário simulado · nada é enviado</DemoTag>
        </div>

        <div className="rs-card" ref={box}>
          {done ? (
            <div className="rs-done" role="status">
              <span className="rs-done__mark" aria-hidden="true"><Check size={26} /></span>
              <h3 tabIndex={-1}>Simulação concluída — nenhum dado foi enviado</h3>
              <p>Em produção, aqui entraria a integração com o atendimento comercial da Aquarela. Os dados digitados ficaram apenas nesta tela e foram descartados.</p>
              <button type="button" className="btn btn--ghost" onClick={reset}><RotateCcw size={16} aria-hidden="true" /> Recomeçar</button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <div className="rs-progress" aria-hidden="true"><i style={{ width: `${((step + 1) / 3) * 100}%` }} /></div>
              <p className="rs-count">Etapa {step + 1} de 3</p>
              <h3 className="rs-step-title" tabIndex={-1}>{STEPS[step]}</h3>

              {step === 0 && (
                <div className="fields">
                  <div className="field"><label htmlFor={id('business')}>Estabelecimento</label><input {...a11y('business')} value={form.business} onChange={(e) => set('business', e.target.value)} autoComplete="organization" />{err('business')}</div>
                  <fieldset className="field">
                    <legend>Segmento</legend>
                    <div className="chips">
                      {SEGMENTS.map((s) => (
                        <label key={s.title} className={`chip ${form.segment === s.title ? 'is-active' : ''}`}>
                          <input type="radio" name="segment" value={s.title} checked={form.segment === s.title} onChange={() => set('segment', s.title)} className="sr-only" />{s.title}
                        </label>
                      ))}
                    </div>
                    {err('segment')}
                  </fieldset>
                  <div className="field"><label htmlFor={id('city')}>Cidade</label><input {...a11y('city')} value={form.city} onChange={(e) => set('city', e.target.value)} autoComplete="address-level2" />{err('city')}</div>
                </div>
              )}
              {step === 1 && (
                <div className="fields">
                  <div className="field"><label htmlFor={id('name')}>Seu nome</label><input {...a11y('name')} value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" />{err('name')}</div>
                  <div className="field"><label htmlFor={id('email')}>E-mail</label><input {...a11y('email')} type="email" inputMode="email" value={form.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" />{err('email')}</div>
                </div>
              )}
              {step === 2 && (
                <div className="fields">
                  <fieldset className="field">
                    <legend>Sabores de interesse</legend>
                    <div className="chips">
                      {FLAVORS.map((f) => {
                        const on = form.interest.includes(f.id);
                        return (
                          <label key={f.id} className={`chip chip--swatch ${on ? 'is-active' : ''}`} style={{ '--c': f.colors.pig[0] } as CSSProperties}>
                            <input type="checkbox" name="interest" checked={on} onChange={() => set('interest', on ? form.interest.filter((x) => x !== f.id) : [...form.interest, f.id])} className="sr-only" /><i aria-hidden="true" />{f.short}
                          </label>
                        );
                      })}
                    </div>
                    {err('interest')}
                  </fieldset>
                  <div className="field"><label htmlFor={id('volume')}>Volume estimado <span className="opt">(opcional)</span></label>
                    <select id={id('volume')} name="volume" value={form.volume} onChange={(e) => set('volume', e.target.value)}>
                      <option value="">Selecione</option>
                      {VOLUMES.map((v) => <option key={v}>{v}</option>)}
                    </select>
                  </div>
                  <div className="field"><label htmlFor={id('note')}>Mensagem <span className="opt">(opcional)</span></label><textarea id={id('note')} name="note" rows={3} value={form.note} onChange={(e) => set('note', e.target.value)} maxLength={500} /></div>
                </div>
              )}

              <div className="rs-actions">
                {step > 0 && <button type="button" className="btn btn--ghost" onClick={back}><ArrowLeft size={16} aria-hidden="true" /> Voltar</button>}
                <button type="submit" className="btn btn--ink">{step < 2 ? <>Continuar <ArrowRight size={16} aria-hidden="true" /></> : 'Simular envio'}</button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
