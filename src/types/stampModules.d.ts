declare module "virtual:stamp-index" {
  type Shapes = Record<string, [body: string, size: number]>;
  export const starts: string[];
  export const loaders: (() => Promise<{ default: Shapes }>)[];
}

declare module "virtual:stamp-names" {
  const names: string;
  export default names;
}
