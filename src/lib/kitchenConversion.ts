// US customary measures derived from 231 cubic inches per US gallon.
const cup = 231 * 0.0254 ** 3 * 1_000_000 / 16;
const volumes = { ml: 1, cup, tbsp: cup / 16, tsp: cup / 48 };
export const kitchenUnits = ["cup", "tbsp", "tsp", "g", "ml"] as const;
export type KitchenUnit = (typeof kitchenUnits)[number];
export type OvenUnit = "C" | "F";

// Masses per US cup from King Arthur Baking's Ingredient Weight Chart,
// except water, which uses a nominal density of 1 g/mL.
export const kitchenIngredients = [
  { es: "Agua", en: "Water", aliases: [], grams: cup },
  { es: "Harina de trigo común", en: "All-purpose flour", aliases: ["harina", "harina de trigo", "harina común", "flour", "plain flour"], grams: 120 },
  { es: "Azúcar blanco granulado", en: "Granulated sugar", aliases: ["azúcar", "azúcar blanco", "sugar", "white sugar"], grams: 198 },
  { es: "Azúcar moreno compacto", en: "Packed brown sugar", aliases: ["azúcar moreno", "brown sugar", "brown sugar, packed"], grams: 213 },
  { es: "Mantequilla", en: "Butter", aliases: [], grams: 227 },
  { es: "Miel", en: "Honey", aliases: [], grams: 336 },
] as const;
export type KitchenIngredient = (typeof kitchenIngredients)[number];

const fractions: Record<string, string> = {
  "¼": "1/4", "½": "1/2", "¾": "3/4", "⅓": "1/3", "⅔": "2/3",
  "⅛": "1/8", "⅜": "3/8", "⅝": "5/8", "⅞": "7/8",
  "⅕": "1/5", "⅖": "2/5", "⅗": "3/5", "⅘": "4/5", "⅙": "1/6", "⅚": "5/6",
};
const quantity = String.raw`(?:\d+[ \t]+\d+\s*[/⁄]\s*\d+|\d*[ \t]*[¼½¾⅓⅔⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚]|\d+\s*[/⁄]\s*\d+|\d+(?:[.,]\d+)?|[.,]\d+)`;

export function parseKitchenAmount(input: string): number | null {
  const normalized = input.trim().replace(/−/g, "-");
  if (!new RegExp(`^[+-]?${quantity}$`).test(normalized)) return null;
  const value = normalized.replace(/[¼½¾⅓⅔⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚]/g, (glyph) => ` ${fractions[glyph]}`).trim();
  const fraction = /^([+-]?)\s*(?:(\d+)\s+)?(\d+)\s*[/⁄]\s*(\d+)$/.exec(value);
  const result = fraction
    ? (fraction[1] === "-" ? -1 : 1) * (Number(fraction[2] ?? 0) + Number(fraction[3]) / Number(fraction[4]))
    : Number(value.replace(",", "."));
  return Number.isFinite(result) ? result : null;
}

export function kitchenDensity(ingredient: KitchenIngredient): number {
  return ingredient.grams / cup;
}

export function needsKitchenDensity(from: KitchenUnit, to: KitchenUnit): boolean {
  return (from === "g") !== (to === "g");
}

export function convertKitchenAmount(amount: number, from: KitchenUnit, to: KitchenUnit, ingredient?: KitchenIngredient): number | null {
  if (!Number.isFinite(amount) || amount < 0) return null;
  if (from === to) return amount;
  const density = ingredient && kitchenDensity(ingredient);
  if (needsKitchenDensity(from, to) && !density) return null;
  const factors = { ...volumes, g: 1 / (density ?? 1) };
  const result = amount * (factors[from] / factors[to]);
  return Number.isFinite(result) ? result : null;
}

export function convertOvenTemperature(amount: number, from: OvenUnit): number | null {
  const result = from === "C" ? amount * 1.8 + 32 : (amount - 32) / 1.8;
  return Number.isFinite(result) && amount >= (from === "C" ? -273.15 : -459.67) ? result : null;
}

export function recipeScale(original: number | null, desired: number | null): number | null {
  if (original === null || desired === null || original <= 0 || desired <= 0) return null;
  const factor = desired / original;
  return Number.isFinite(factor) && factor > 0 ? factor : null;
}

export function formatKitchenAmount(value: number, locale: string): string {
  // Four significant digits: enough for a kitchen scale, without false precision.
  return new Intl.NumberFormat(locale, { useGrouping: false, maximumSignificantDigits: 4 }).format(value);
}

const unitWords = {
  es: { cup: ["taza", "tazas"], tbsp: ["cucharada", "cucharadas"], tsp: ["cucharadita", "cucharaditas"], g: ["g", "g"], ml: ["ml", "ml"] },
  en: { cup: ["cup", "cups"], tbsp: ["tablespoon", "tablespoons"], tsp: ["teaspoon", "teaspoons"], g: ["g", "g"], ml: ["ml", "ml"] },
} as const;

// Singular only when the formatted amount is exactly "1".
export function kitchenUnitWord(unit: KitchenUnit, formattedAmount: string, locale: string): string {
  const [singular, plural] = unitWords[locale === "es" ? "es" : "en"][unit];
  return formattedAmount === "1" ? singular : plural;
}

const units: Record<KitchenUnit, string> = {
  cup: "tazas?|cups?",
  tbsp: "cucharadas?|tbsp|tablespoons?|cdas?",
  tsp: "cucharaditas?|tsp|teaspoons?|cdtas?",
  g: "gramos?|grams?|g",
  ml: "mililitros?|milliliters?|millilitres?|ml",
};
const unitPattern = Object.entries(units).map(([key, pattern]) => `(?<${key}>${pattern})`).join("|");
const ingredientLine = new RegExp(
  `^(?<prefix>[ \\t]*(?:[-*•][ \\t]+|\\d+[.)][ \\t]+)?)(?<amount>${quantity})[ \\t]*(?:${unitPattern})(?<suffix>\\.?(?:[ \\t]+.*)?)$`,
  "iu",
);
const countLine = new RegExp(
  `^([ \\t]*(?:[-*•][ \\t]+|\\d+[.)][ \\t]+)?)(${quantity})([ \\t]+)(huevos?|eggs?|dientes? de ajo|cloves? of garlic)(?=$|[, \\t])(.*)$`,
  "iu",
);
const countWords: [RegExp, string, string][] = [
  [/^huevos?$/iu, "huevo", "huevos"],
  [/^eggs?$/iu, "egg", "eggs"],
  [/^dientes? de ajo$/iu, "diente de ajo", "dientes de ajo"],
  [/^cloves? of garlic$/iu, "clove of garlic", "cloves of garlic"],
];
const degrees = String.raw`[+−-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)`;
const temperature = new RegExp(
  String.raw`(?<![\p{L}\p{N}.,/+−-])(${degrees})(?:([ \t]*[-–—][ \t]*|[ \t]+(?:a|to)[ \t]+)(${degrees}))?[ \t]*[°º˚][ \t]*([CF])(?![\p{L}\p{N}])`,
  "giu",
);
const normalize = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");

type RecipeOptions = {
  factor: number;
  target: "keep" | "metric" | "cups";
  oven: "keep" | OvenUnit;
  locale: string;
};
type RecipeIssue = "density" | "amount" | "line" | "temperature";

export function convertKitchenRecipe(text: string, options: RecipeOptions) {
  const issues: { line: number; reason: RecipeIssue }[] = [];
  const output = text.split(/(\r\n|\n|\r)/).map((line, index) => {
    if (index % 2 !== 0) return line;
    const warn = (reason: RecipeIssue) => issues.push({ line: index / 2 + 1, reason });
    const format = (value: number) => formatKitchenAmount(value, options.locale);
    const ingredientMatch = ingredientLine.exec(line)?.groups;
    const count = countLine.exec(line);
    if (ingredientMatch) {
      const { amount, prefix, suffix } = ingredientMatch;
      const from = kitchenUnits.find((unit) => ingredientMatch[unit])!;
      const name = normalize(suffix.replace(/^\.?\s*(?:de\s+|of\s+)?/iu, "").trim());
      const ingredient = kitchenIngredients.find((item) =>
        [item.es, item.en, ...item.aliases].some((alias) =>
          name === normalize(alias) || name.startsWith(`${normalize(alias)},`)));
      const to = options.target === "metric"
        ? (from === "g" || (ingredient && ingredient.en !== "Water") ? "g" : "ml")
        : options.target === "cups" ? "cup" : from;
      if (needsKitchenDensity(from, to) && !ingredient) {
        warn("density");
        return line;
      }
      const value = parseKitchenAmount(amount);
      const result = value === null ? null : convertKitchenAmount(value * options.factor, from, to, ingredient);
      if (result === null) {
        warn("amount");
        return line;
      }
      if (from === to && options.factor === 1) return line;
      const text = format(result);
      return `${prefix}${text} ${kitchenUnitWord(to, text, options.locale)}${suffix.replace(/^\./, "")}`;
    }

    if (count && options.factor !== 1) {
      const value = parseKitchenAmount(count[2]);
      if (value !== null && Number.isFinite(value * options.factor)) {
        const text = format(value * options.factor);
        const [, singular, plural] = countWords.find(([pattern]) => pattern.test(count[4]))!;
        return `${count[1]}${text}${count[3]}${text === "1" ? singular : plural}${count[5]}`;
      }
      warn("amount");
      return line;
    }

    let hasTemperature = false;
    const converted = line.replace(temperature, (match, amount: string, separator: string | undefined, end: string | undefined, source: string) => {
      hasTemperature = true;
      const from = source.toUpperCase() as OvenUnit;
      if (options.oven === "keep" || options.oven === from) return match;
      const inputs = end === undefined ? [amount] : [amount, end];
      const results = inputs.map((input) => convertOvenTemperature(Number(input.replace("−", "-").replace(",", ".")), from));
      if (results.some((result) => result === null)) {
        warn("temperature");
        return match;
      }
      return `${results.map((result) => format(result!)).join(separator ?? "")} °${options.oven}`;
    });
    if (!count && /^\s*(?:[-*•]\s+)?(?:[+−-]?\d|[.,]\d|[¼½¾⅓⅔⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚])/.test(line)
      && !/^\s*\d+[.)]\s+\p{L}/u.test(line) && !hasTemperature) warn("line");
    return converted;
  }).join("");
  return { output, issues };
}
