// Deno çalışma zamanı için asgari türler (Edge Function kaynakları Node tsc'siyle de denetlensin diye)
declare const Deno: { env: { get(ad: string): string | undefined }; serve(h: (r: Request) => Response | Promise<Response>): void };
declare module 'npm:postgres@3.4.5' {
  const postgres: (url: string, o?: Record<string, unknown>) => Sql;
  export default postgres;
  export interface Sql {
    <T = any>(parcalar: TemplateStringsArray, ...degerler: unknown[]): Promise<T[]> & { count?: number };
    json(v: unknown): unknown;
    begin<T>(f: (sql: Sql) => Promise<T>): Promise<T>;
    unsafe<T = any>(q: string, p?: unknown[]): Promise<T[]>;
  }
}
