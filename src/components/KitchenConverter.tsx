"use client";

import { useState } from "react";
import {
  convertKitchenAmount, convertKitchenRecipe, convertOvenTemperature, formatKitchenAmount,
  kitchenDensity, kitchenIngredients, kitchenUnits, kitchenUnitWord, needsKitchenDensity, parseKitchenAmount, recipeScale,
  type KitchenUnit, type OvenUnit,
} from "@/lib/kitchenConversion";

const field = "block w-full min-w-0 rounded-xl border border-border/40 bg-surface px-3 py-2.5 text-white focus-visible:outline-2 focus-visible:outline-primary";
const panel = "min-w-0 space-y-3 rounded-xl border border-border/30 p-4";
const grid = "grid gap-3 sm:grid-cols-2";
const resultStyle = "block break-words rounded-xl border border-primary/30 bg-primary/5 p-3 text-white";

const labels = {
  es: {
    measures: "Medidas de cocina", amount: "Cantidad", from: "Unidad de origen", to: "Unidad de destino",
    ingredient: "Ingrediente", choose: "Selecciona un ingrediente", approximation: "aprox.",
    badAmount: "Introduce una cantidad válida, igual o mayor que cero.",
    missing: "Elige un ingrediente para convertir entre masa y volumen.",
    badResult: "El resultado está fuera del intervalo admitido.",
    oven: "Temperatura de horno", temperature: "Temperatura", scale: "Escala de temperatura",
    badTemperature: "Introduce una temperatura válida, igual o superior al cero absoluto.",
    recipe: "Convertir y escalar una receta", original: "Raciones originales", desired: "Raciones deseadas",
    badServings: "Introduce dos cantidades de raciones positivas con un factor válido.",
    target: "Medidas en la receta", keep: "Conservar unidades", metric: "Gramos o mililitros",
    cups: "Tazas US", recipeOven: "Temperaturas en la receta", keepOven: "Conservar temperaturas",
    pasted: "Receta original", converted: "Receta convertida",
    hint: "Pon un ingrediente por línea y empieza por su cantidad. Usa °C o °F para las temperaturas.",
    example: "1 ½ tazas de harina de trigo común\n2 huevos\nHornear a 180 °C durante 25 minutos.",
    empty: "Pega una receta para ver el resultado.",
    review: "Revisa estas líneas. Sus cantidades o temperaturas se han conservado.",
    line: "Línea", density: "Ingrediente sin densidad conocida.", quantity: "Cantidad inválida o fuera de intervalo.",
    unrecognized: "Formato o unidad sin reconocer.", invalidOven: "Temperatura inválida.",
    densities: "Densidades de referencia", gramsCup: "g por taza US", source: "Tabla de pesos de ingredientes de King Arthur Baking",
    densityNote: "Los pesos por taza aproximan la densidad. El agua usa 1 g/mL. El llenado, la humedad y la preparación cambian el peso real.",
    units: { cup: "Taza US", tbsp: "Cucharada US", tsp: "Cucharadita US", g: "Gramo (g)", ml: "Mililitro (mL)" },
    ingredientHint: "El ingrediente solo se usa al pasar entre masa (g) y volumen.",
    usNote: "Medidas US: 1 taza = 236,59 mL; 1 cucharada = 14,79 mL; 1 cucharadita = 4,93 mL.",
  },
  en: {
    measures: "Kitchen measurements", amount: "Amount", from: "From unit", to: "To unit",
    ingredient: "Ingredient", choose: "Choose an ingredient", approximation: "approx.",
    badAmount: "Enter a valid amount of zero or more.",
    missing: "Choose an ingredient to convert between mass and volume.",
    badResult: "The result is outside the supported range.",
    oven: "Oven temperature", temperature: "Temperature", scale: "Temperature scale",
    badTemperature: "Enter a valid temperature at or above absolute zero.",
    recipe: "Convert and scale a recipe", original: "Original servings", desired: "Desired servings",
    badServings: "Enter two positive serving counts with a valid scaling factor.",
    target: "Recipe measurements", keep: "Keep units", metric: "Grams or millilitres",
    cups: "US cups", recipeOven: "Recipe temperatures", keepOven: "Keep temperatures",
    pasted: "Original recipe", converted: "Converted recipe",
    hint: "Put one ingredient per line and start with its amount. Use °C or °F for temperatures.",
    example: "1 ½ cups all-purpose flour\n2 eggs\nBake at 350 °F for 25 minutes.",
    empty: "Paste a recipe to see the result.",
    review: "Review these lines. Their amounts or temperatures were left as entered.",
    line: "Line", density: "Ingredient has no known density.", quantity: "Invalid or out-of-range amount.",
    unrecognized: "Unrecognized format or unit.", invalidOven: "Invalid temperature.",
    densities: "Reference densities", gramsCup: "g per US cup", source: "King Arthur Baking Ingredient Weight Chart",
    densityNote: "Weights per cup give approximate densities. Water uses 1 g/mL. Filling method, moisture and preparation affect actual weight.",
    units: { cup: "US cup", tbsp: "US tablespoon", tsp: "US teaspoon", g: "Gram (g)", ml: "Millilitre (mL)" },
    ingredientHint: "The ingredient is only used when converting between mass (g) and volume.",
    usNote: "US measures: 1 cup = 236.59 mL; 1 tablespoon = 14.79 mL; 1 teaspoon = 4.93 mL.",
  },
};

export default function KitchenConverter({ locale }: { locale: string }) {
  const language = locale === "es" ? "es" : "en";
  const t = labels[language];
  const format = (value: number) => formatKitchenAmount(value, language);
  const [amount, setAmount] = useState("1");
  const [from, setFrom] = useState<KitchenUnit>("cup");
  const [to, setTo] = useState<KitchenUnit>("g");
  const [ingredientName, setIngredientName] = useState<string>(kitchenIngredients[1].en);
  const [degrees, setDegrees] = useState(language === "es" ? "180" : "350");
  const [ovenUnit, setOvenUnit] = useState<OvenUnit>(language === "es" ? "C" : "F");
  const [original, setOriginal] = useState("4");
  const [desired, setDesired] = useState("4");
  const [recipe, setRecipe] = useState("");
  const [target, setTarget] = useState<"keep" | "metric" | "cups">("metric");
  const [recipeOven, setRecipeOven] = useState<"keep" | OvenUnit>("keep");
  const ingredient = kitchenIngredients.find((item) => item.en === ingredientName);
  const densityNeeded = needsKitchenDensity(from, to);
  const quantity = parseKitchenAmount(amount);
  const converted = quantity === null ? null : convertKitchenAmount(quantity, from, to, ingredient);
  const degreesValue = parseKitchenAmount(degrees);
  const oven = degreesValue === null ? null : convertOvenTemperature(degreesValue, ovenUnit);
  const factor = recipeScale(parseKitchenAmount(original), parseKitchenAmount(desired));
  const batch = factor !== null && recipe.trim()
    ? convertKitchenRecipe(recipe, { factor, target, oven: recipeOven, locale: language })
    : null;
  const issueText = { density: t.density, amount: t.quantity, line: t.unrecognized, temperature: t.invalidOven };

  return (
    <div className="space-y-5">
      <fieldset className={panel}>
        <legend className="font-semibold">{t.measures}</legend>
        <div className={grid}>
          <label>{t.amount}<input className={field} value={amount} maxLength={60}
            onChange={(event) => setAmount(event.target.value)} /></label>
          <label>{t.ingredient}
            <select className={field} value={ingredientName} disabled={!densityNeeded} aria-describedby="kitchen-ingredient-hint"
              onChange={(event) => setIngredientName(event.target.value)}>
              <option value="">{t.choose}</option>
              {kitchenIngredients.map((item) => <option key={item.en} value={item.en}>{item[language]}</option>)}
            </select>
          </label>
          <label>{t.from}
            <select className={field} value={from} onChange={(event) => setFrom(event.target.value as KitchenUnit)}>
              {kitchenUnits.map((unit) => <option key={unit} value={unit}>{t.units[unit]}</option>)}
            </select>
          </label>
          <label>{t.to}
            <select className={field} value={to} onChange={(event) => setTo(event.target.value as KitchenUnit)}>
              {kitchenUnits.map((unit) => <option key={unit} value={unit}>{t.units[unit]}</option>)}
            </select>
          </label>
        </div>
        <p id="kitchen-ingredient-hint" className="text-sm text-text-muted">{t.ingredientHint}</p>
        <p className="text-sm text-text-muted">{t.usNote}</p>
        <output className={resultStyle}>
          {converted !== null
            ? `${densityNeeded ? `${t.approximation} ` : ""}${format(converted)} ${kitchenUnitWord(to, format(converted), language)}`
            : quantity === null || quantity < 0 ? t.badAmount : densityNeeded && !ingredient ? t.missing : t.badResult}
        </output>
      </fieldset>

      <fieldset className={panel}>
        <legend className="font-semibold">{t.oven}</legend>
        <div className={grid}>
          <label>{t.temperature}<input className={field} inputMode="decimal" value={degrees}
            maxLength={60} onChange={(event) => setDegrees(event.target.value)} /></label>
          <label>{t.scale}
            <select className={field} value={ovenUnit} onChange={(event) => setOvenUnit(event.target.value as OvenUnit)}>
              <option value="C">°C</option><option value="F">°F</option>
            </select>
          </label>
        </div>
        <output className={resultStyle}>{oven === null ? t.badTemperature : `${format(oven)} °${ovenUnit === "C" ? "F" : "C"}`}</output>
      </fieldset>

      <fieldset className={panel}>
        <legend className="font-semibold">{t.recipe}</legend>
        <div className={grid}>
          <label>{t.original}<input className={field} inputMode="decimal" value={original}
            maxLength={60} onChange={(event) => setOriginal(event.target.value)} /></label>
          <label>{t.desired}<input className={field} inputMode="decimal" value={desired}
            maxLength={60} onChange={(event) => setDesired(event.target.value)} /></label>
          <label>{t.target}
            <select className={field} value={target} onChange={(event) => setTarget(event.target.value as typeof target)}>
              <option value="keep">{t.keep}</option><option value="metric">{t.metric}</option>
              <option value="cups">{t.cups}</option>
            </select>
          </label>
          <label>{t.recipeOven}
            <select className={field} value={recipeOven} onChange={(event) => setRecipeOven(event.target.value as typeof recipeOven)}>
              <option value="keep">{t.keepOven}</option><option value="C">°C</option><option value="F">°F</option>
            </select>
          </label>
        </div>
        <p id="kitchen-recipe-hint" className="text-sm text-text-muted">{t.hint}</p>
        <div className={grid}>
          <label>{t.pasted}<textarea className={field} rows={8} maxLength={20000} value={recipe}
            aria-describedby="kitchen-recipe-hint" placeholder={t.example} onChange={(event) => setRecipe(event.target.value)} /></label>
          <label>{t.converted}<textarea className={field} rows={8} value={batch?.output ?? ""} readOnly /></label>
        </div>
        <p role="status" className="text-sm text-text-muted">
          {factor === null ? t.badServings : !batch ? t.empty : batch.issues.length ? t.review : null}
        </p>
        {batch && batch.issues.length > 0 && (
          <ul className="max-h-40 list-disc overflow-auto ps-5 text-sm" tabIndex={0} aria-label={t.review}>
            {batch.issues.map(({ line, reason }, index) => (
              <li key={index}>{t.line} {line}. {issueText[reason]}</li>
            ))}
          </ul>
        )}
      </fieldset>

      <details className={panel}>
        <summary className="cursor-pointer font-semibold">{t.densities}</summary>
        <p className="text-sm text-text-muted">{t.densityNote}</p>
        <table className="w-full text-start text-sm">
          <thead><tr><th scope="col" className="text-start">{t.ingredient}</th>
            <th scope="col" className="text-end">{t.gramsCup}</th><th scope="col" className="text-end">g/mL</th></tr></thead>
          <tbody>{kitchenIngredients.map((item) => (
            <tr key={item.en} className="border-t border-border/30">
              <th scope="row" className="py-2 text-start font-normal">{item[language]}</th>
              <td className="text-end">{format(Math.round(item.grams * 100) / 100)}</td>
              <td className="text-end">{format(Math.round(kitchenDensity(item) * 1000) / 1000)}</td>
            </tr>
          ))}</tbody>
        </table>
        <p className="text-sm text-text-muted">{t.source}</p>
      </details>
    </div>
  );
}
