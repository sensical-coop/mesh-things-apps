import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { IntlProvider } from "react-intl";
import { expect, test } from "vitest";
import { loadMessages } from "@/lib/messages";
import { useMeasurementName } from "@/pages/devices/detail/use-measurement-name";

const MESSAGES = { en: await loadMessages("en"), es: await loadMessages("es") };

function nameIn(locale: "en" | "es") {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <IntlProvider locale={locale} defaultLocale="en" messages={MESSAGES[locale]}>
      {children}
    </IntlProvider>
  );
  return renderHook(() => useMeasurementName(), { wrapper }).result.current;
}

test("a channel is named by its field in the reader's language, numbered families included", () => {
  const name = nameIn("es");
  expect(name("environment.barometric_pressure", "Barometric pressure")).toBe("Presión barométrica");
  expect(name("derived.dew_point")).toBe("Punto de rocío");
  expect(name("power.ch3_voltage")).toBe("Tensión, canal 3");
  expect(name("air_quality.pm25_standard")).toBe("PM2,5 (estándar)");
  expect(name("air_quality.particles_03um")).toBe("Partículas de 0,3 µm");
});

test("a field without a translation keeps the catalog's name, else reads as words", () => {
  const name = nameIn("en");
  expect(name("environment.new_sensor_field", "New sensor")).toBe("New sensor");
  expect(name("environment.new_sensor_field")).toBe("New sensor field");
});
