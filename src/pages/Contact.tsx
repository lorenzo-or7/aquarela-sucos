import { useId, useState, type FormEvent } from 'react';
import { Check, Mail } from 'lucide-react';
import { DEMO } from '../data/demo';
import { href, usePageMeta } from '../lib/router';
import { DemoTag } from '../components/ui/Pigment';
import { PageHeader } from './PageHeader';

/** Contato: formulário simulado (validação local, nada enviado) e e-mail placeholder sem link real. */
export default function Contact() {
  usePageMeta('Contato', 'Fale com a Aquarela (demonstração).');
  const uid = useId();
  const [v, setV] = useState({ name: '', email: '', topic: 'Dúvida sobre sabores', msg: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (v.name.trim().length < 2) er.name = 'Informe seu nome.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) er.email = 'Use um e-mail no formato nome@dominio.com.';
    if (v.msg.trim().length < 5) er.msg = 'Escreva sua mensagem.';
    setErrors(er);
    const first = Object.keys(er)[0];
    if (first) { e.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus(); return; }
    setDone(true);
    setV({ name: '', email: '', topic: 'Dúvida sobre sabores', msg: '' });
  };
  const f = (k: keyof typeof v) => ({ id: `${uid}-${k}`, name: k, value: v[k], 'aria-invalid': !!errors[k] || undefined, 'aria-describedby': errors[k] ? `${uid}-${k}-e` : undefined, onChange: (e: { target: { value: string } }) => { setV((s) => ({ ...s, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: '' })); } });
  const err = (k: string) => errors[k] ? <p className="field-error" id={`${uid}-${k}-e`}>{errors[k]}</p> : null;

  return (
    <div className="page contact-page">
      <PageHeader eyebrow="Contato" title="Vamos conversar." lead="Dúvidas sobre os sabores, parcerias ou imprensa." tint="#F4E3A3" tint2="#C9D8B6" n={1} />
      <div className="container contact-grid">
        <aside className="contact-side">
          <p className="contact-mail"><Mail size={18} aria-hidden="true" /> {DEMO.contactEmail}</p>
          <DemoTag>Contato de exemplo</DemoTag>
          <p>Para revenda, use o <a href={href('/revendedores')}>formulário de parceiros</a>.</p>
        </aside>
        <div className="rs-card">
          {done ? (
            <div className="rs-done" role="status">
              <span className="rs-done__mark" aria-hidden="true"><Check size={26} /></span>
              <h2>Simulação concluída — nenhum dado foi enviado</h2>
              <p>Esta é uma demonstração: a mensagem não saiu do seu navegador e os campos foram limpos.</p>
              <button type="button" className="btn btn--ghost" onClick={() => setDone(false)}>Escrever outra mensagem</button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="fields">
              <div className="field"><label htmlFor={`${uid}-name`}>Nome</label><input {...f('name')} autoComplete="name" />{err('name')}</div>
              <div className="field"><label htmlFor={`${uid}-email`}>E-mail</label><input {...f('email')} type="email" inputMode="email" autoComplete="email" />{err('email')}</div>
              <div className="field"><label htmlFor={`${uid}-topic`}>Assunto</label>
                <select {...f('topic')}><option>Dúvida sobre sabores</option><option>Parcerias</option><option>Imprensa</option><option>Outro</option></select>
              </div>
              <div className="field"><label htmlFor={`${uid}-msg`}>Mensagem</label><textarea {...f('msg')} rows={5} maxLength={800} />{err('msg')}</div>
              <button type="submit" className="btn btn--ink">Simular envio</button>
              <p className="fine">Demonstração: nenhum dado é enviado ou armazenado.</p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
