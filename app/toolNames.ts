import type { Language } from "./i18n";

const el: [RegExp, string][] = [
  [/Screwdriver/gi, "Κατσαβίδι"], [/Flathead/gi, "Ίσιο"], [/Phillips/gi, "Σταυρωτό"], [/Pozidriv/gi, "Pozidriv"], [/Torx/gi, "Torx"],
  [/Insulated/gi, "Μονωμένο"], [/Precision/gi, "Ακριβείας"], [/Voltage Tester/gi, "Δοκιμαστικό τάσης"], [/Magnetic/gi, "Μαγνητικό"],
  [/Ratchet/gi, "Καστάνιας"], [/Stubby/gi, "Κοντό"], [/Long Reach/gi, "Μακρύ"], [/Nut Driver/gi, "Κατσαβίδι παξιμαδιών"], [/Set/gi, "Σετ"],
  [/Cordless Drill/gi, "Επαναφορτιζόμενο δράπανο"], [/Impact Driver/gi, "Παλμικό κατσαβίδι"], [/Angle Grinder/gi, "Γωνιακός τροχός"],
  [/Rotary Hammer/gi, "Περιστροφικό πιστολέτο"], [/Circular Saw/gi, "Δισκοπρίονο"], [/Jigsaw/gi, "Σέγα"], [/Reciprocating Saw/gi, "Σπαθοσέγα"],
  [/Oscillating Tool/gi, "Πολυεργαλείο"], [/Heat Gun/gi, "Πιστόλι θερμού αέρα"], [/Demolition Hammer/gi, "Κατεδαφιστικό πιστολέτο"],
  [/Hammer Drill/gi, "Κρουστικό δράπανο"], [/Drill/gi, "Δράπανο"], [/Battery Charger/gi, "Φορτιστής μπαταρίας"], [/Battery/gi, "Μπαταρία"],
  [/Charger/gi, "Φορτιστής"], [/Ladder/gi, "Σκάλα"], [/Tester/gi, "Δοκιμαστικό"], [/Meter/gi, "Μετρητής"], [/Laser/gi, "Λέιζερ"],
  [/Cutter/gi, "Κόφτης"], [/Pliers/gi, "Πένσα"], [/Wrench/gi, "Κλειδί"], [/Hammer/gi, "Σφυρί"], [/Cable/gi, "Καλώδιο"],
  [/Light/gi, "Φως"], [/Gloves/gi, "Γάντια"], [/Helmet/gi, "Κράνος"], [/Glasses/gi, "Γυαλιά"],
];
const de: [RegExp, string][] = [
  [/Screwdriver/gi, "Schraubendreher"], [/Flathead/gi, "Schlitz"], [/Phillips/gi, "Kreuzschlitz"], [/Insulated/gi, "Isoliert"],
  [/Precision/gi, "Präzision"], [/Voltage Tester/gi, "Spannungsprüfer"], [/Magnetic/gi, "Magnetisch"], [/Ratchet/gi, "Ratsche"],
  [/Nut Driver/gi, "Steckschlüssel"], [/Set/gi, "Satz"], [/Cordless Drill/gi, "Akku-Bohrschrauber"], [/Impact Driver/gi, "Schlagschrauber"],
  [/Angle Grinder/gi, "Winkelschleifer"], [/Rotary Hammer/gi, "Bohrhammer"], [/Circular Saw/gi, "Kreissäge"], [/Jigsaw/gi, "Stichsäge"],
  [/Reciprocating Saw/gi, "Säbelsäge"], [/Heat Gun/gi, "Heißluftpistole"], [/Hammer Drill/gi, "Schlagbohrmaschine"], [/Drill/gi, "Bohrmaschine"],
  [/Battery Charger/gi, "Akku-Ladegerät"], [/Battery/gi, "Akku"], [/Charger/gi, "Ladegerät"], [/Ladder/gi, "Leiter"],
  [/Tester/gi, "Prüfer"], [/Meter/gi, "Messgerät"], [/Cutter/gi, "Schneider"], [/Pliers/gi, "Zange"], [/Wrench/gi, "Schlüssel"],
  [/Hammer/gi, "Hammer"], [/Cable/gi, "Kabel"], [/Light/gi, "Licht"], [/Gloves/gi, "Handschuhe"], [/Helmet/gi, "Helm"], [/Glasses/gi, "Brille"],
];
const cats: Record<string, { el: string; de: string }> = {
  Screwdrivers: { el: "Κατσαβίδια", de: "Schraubendreher" }, PowerTools: { el: "Ηλεκτρικά εργαλεία", de: "Elektrowerkzeuge" },
  BatteriesChargers: { el: "Μπαταρίες / Φορτιστές", de: "Akkus / Ladegeräte" }, MeasuringTools: { el: "Μετρητικά", de: "Messgeräte" },
  HandTools: { el: "Εργαλεία χειρός", de: "Handwerkzeuge" }, Safety: { el: "Ασφάλεια", de: "Sicherheit" },
  CustomTools: { el: "Δικά μου εργαλεία", de: "Eigene Werkzeuge" }, General: { el: "Γενικά", de: "Allgemein" },
};
export const displayToolName = (name: string, language: Language) => {
  if (language === "en") return name;
  return (language === "el" ? el : de).reduce((out, [re, val]) => out.replace(re, val), name);
};
export const displayCategory = (name: string, language: Language) => language === "en" ? name : cats[name]?.[language] || name;
