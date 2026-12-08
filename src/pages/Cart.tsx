import { CartContents } from '../components/cart/CartDrawer';
import { usePageMeta } from '../lib/router';
import { PageHeader } from './PageHeader';

export default function Cart() {
  usePageMeta('Sacola', 'Revise sua sacola Aquarela e simule o pedido (protótipo, sem pagamento).');
  return (
    <div className="page cart-page">
      <PageHeader eyebrow="Sacola" title="Sua seleção" lead="Revise as garrafas e caixas. A simulação gera um resumo local: nada é cobrado nem enviado." tint="#F4E3A3" tint2="#DCC8E5" n={4} />
      <div className="container cart-page__in"><CartContents /></div>
    </div>
  );
}
