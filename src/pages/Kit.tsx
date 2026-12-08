import { KitBuilder } from '../components/kit/KitBuilder';
import { usePageMeta } from '../lib/router';

export default function Kit() {
  usePageMeta('Monte sua caixa', 'Monte uma caixa de 6 ou 12 garrafas Aquarela de 300 ml, combinando os seis sabores.');
  return (
    <div className="page kit-page section--sand">
      <div className="container"><KitBuilder headingLevel={1} /></div>
    </div>
  );
}
