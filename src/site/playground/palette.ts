export interface TemplatePalette {
  bg: string;
  surface: string;
  ink: string;
  accent: string;
}

export interface PlaygroundBundleData {
  templates: Array<{
    id: string;
    name: Record<string, string>;
    aspect: string;
    width: number;
    height: number;
    category: string;
    styleFamily: string;
    description: Record<string, string>;
    palette: TemplatePalette;
    css: string;
  }>;
}

export function extractTemplatePaletteFromCss(css: string): TemplatePalette {
  const rootMatch = css.match(/:root\s*\{([\s\S]*?)\}/);
  const block = rootMatch ? rootMatch[1] : css;
  const pick = (varName: string, fallback: string) => {
    const m = block.match(new RegExp(`--${varName}\\s*:\\s*([^;\\n]+)`));
    return m ? m[1].trim() : fallback;
  };
  return {
    bg: pick('bg', '#121216'),
    surface: pick('surface', '#1c1e26'),
    ink: pick('ink', '#f4f4f6'),
    accent: pick('accent', '#18181b'),
  };
}
