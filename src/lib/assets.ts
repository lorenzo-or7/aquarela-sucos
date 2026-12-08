/** Resolve caminhos de public/ respeitando a base configurável do Vite. */
export const asset = (p: string) => (/^https?:/.test(p) ? p : `${import.meta.env.BASE_URL}${p.replace(/^\//, '')}`);
