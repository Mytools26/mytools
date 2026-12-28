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
  [/Light/gi, "Φως"], [/Gloves/gi, "Γάντια"], [/Helmet/gi, "Κράνος"], [/Glasses/gi, "Γυαλιά"], [/Pipe/gi,"Σωλήνας"], [/Welding/gi,"Συγκόλλησης"], [/Saw/gi,"Πριόνι"], [/Brush/gi,"Πινέλο"], [/Roller/gi,"Ρολό"], [/Paint/gi,"Βαφή"], [/Wood/gi,"Ξύλο"], [/Concrete/gi,"Σκυρόδεμα"], [/Forklift/gi,"Κλαρκ"], [/Scanner/gi,"Σαρωτής"], [/Box/gi,"Κουτί"], [/Tape/gi,"Ταινία"], [/Level/gi,"Αλφάδι"], [/Square/gi,"Γωνία"], [/Clamp/gi,"Σφιγκτήρας"], [/Chisel/gi,"Σκαρπέλο"], [/Plane/gi,"Πλάνη"], [/Sandpaper/gi,"Γυαλόχαρτο"], [/Sander/gi,"Τριβείο"], [/Sprayer/gi,"Ψεκαστήρας"], [/Mask/gi,"Μάσκα"], [/Boot/gi,"Μπότα"], [/Vest/gi,"Γιλέκο"],
];
const de: [RegExp, string][] = [
  [/Screwdriver/gi, "Schraubendreher"], [/Flathead/gi, "Schlitz"], [/Phillips/gi, "Kreuzschlitz"], [/Insulated/gi, "Isoliert"],
  [/Precision/gi, "Präzision"], [/Voltage Tester/gi, "Spannungsprüfer"], [/Magnetic/gi, "Magnetisch"], [/Ratchet/gi, "Ratsche"],
  [/Nut Driver/gi, "Steckschlüssel"], [/Set/gi, "Satz"], [/Cordless Drill/gi, "Akku-Bohrschrauber"], [/Impact Driver/gi, "Schlagschrauber"],
  [/Angle Grinder/gi, "Winkelschleifer"], [/Rotary Hammer/gi, "Bohrhammer"], [/Circular Saw/gi, "Kreissäge"], [/Jigsaw/gi, "Stichsäge"],
  [/Reciprocating Saw/gi, "Säbelsäge"], [/Heat Gun/gi, "Heißluftpistole"], [/Hammer Drill/gi, "Schlagbohrmaschine"], [/Drill/gi, "Bohrmaschine"],
  [/Battery Charger/gi, "Akku-Ladegerät"], [/Battery/gi, "Akku"], [/Charger/gi, "Ladegerät"], [/Ladder/gi, "Leiter"],
  [/Tester/gi, "Prüfer"], [/Meter/gi, "Messgerät"], [/Cutter/gi, "Schneider"], [/Pliers/gi, "Zange"], [/Wrench/gi, "Schlüssel"],
  [/Hammer/gi, "Hammer"], [/Cable/gi, "Kabel"], [/Light/gi, "Licht"], [/Gloves/gi, "Handschuhe"], [/Helmet/gi, "Helm"], [/Glasses/gi, "Brille"], [/Pipe/gi,"Rohr"], [/Welding/gi,"Schweiß"], [/Saw/gi,"Säge"], [/Brush/gi,"Pinsel"], [/Roller/gi,"Rolle"], [/Paint/gi,"Farbe"], [/Wood/gi,"Holz"], [/Concrete/gi,"Beton"], [/Forklift/gi,"Stapler"], [/Scanner/gi,"Scanner"], [/Box/gi,"Kiste"], [/Tape/gi,"Band"], [/Level/gi,"Wasserwaage"], [/Clamp/gi,"Klemme"], [/Chisel/gi,"Stechbeitel"], [/Sander/gi,"Schleifer"], [/Mask/gi,"Maske"], [/Vest/gi,"Weste"],
];
const cats: Record<string, { el: string; de: string }> = {
  Electrician:{el:"Ηλεκτρολόγος",de:"Elektriker"}, Plumber:{el:"Υδραυλικός",de:"Klempner"}, HVAC:{el:"Ψυκτικός / Θέρμανση",de:"Klima / Heizung"},
  Construction:{el:"Οικοδομή",de:"Bau"}, Welder:{el:"Συγκολλητής",de:"Schweißer"}, Carpenter:{el:"Ξυλουργός",de:"Tischler"},
  Painter:{el:"Ελαιοχρωματιστής",de:"Maler"}, Warehouse:{el:"Αποθήκη",de:"Lager"}, Logistics:{el:"Logistics",de:"Logistik"},
  FacilityManagement:{el:"Διαχείριση κτιρίων",de:"Gebäudemanagement"}, Medical:{el:"Ιατρικά",de:"Medizin"},
  Screwdrivers: { el: "Κατσαβίδια", de: "Schraubendreher" }, PowerTools: { el: "Ηλεκτρικά εργαλεία", de: "Elektrowerkzeuge" },
  BatteriesChargers: { el: "Μπαταρίες / Φορτιστές", de: "Akkus / Ladegeräte" }, MeasuringTools: { el: "Μετρητικά", de: "Messgeräte" },
  HandTools: { el: "Εργαλεία χειρός", de: "Handwerkzeuge" }, Safety: { el: "Ασφάλεια", de: "Sicherheit" },
  BasicHandTools:{el:"Βασικά εργαλεία χειρός",de:"Basis-Handwerkzeuge"}, BrushesRollers:{el:"Πινέλα / Ρολά",de:"Pinsel / Rollen"},
  CableTools:{el:"Εργαλεία καλωδίων",de:"Kabelwerkzeuge"}, CablesConduits:{el:"Καλώδια / Σωλήνες",de:"Kabel / Rohre"},
  ChiselsPlanes:{el:"Σκαρπέλα / Πλάνες",de:"Stechbeitel / Hobel"}, ClampingTools:{el:"Σφιγκτήρες",de:"Spannwerkzeuge"},
  CleaningEquipment:{el:"Εξοπλισμός καθαρισμού",de:"Reinigungsgeräte"}, CleaningMaintenance:{el:"Καθαρισμός / Συντήρηση",de:"Reinigung / Wartung"},
  ConcreteTools:{el:"Εργαλεία σκυροδέματος",de:"Betonwerkzeuge"}, DiagnosticEquipment:{el:"Διαγνωστικός εξοπλισμός",de:"Diagnosegeräte"},
  DrainageTools:{el:"Εργαλεία αποχέτευσης",de:"Abflusswerkzeuge"}, DrillingTools:{el:"Εργαλεία διάτρησης",de:"Bohrwerkzeuge"},
  ExcavationEarthworks:{el:"Εκσκαφές",de:"Erdarbeiten"}, ForkliftsHandling:{el:"Κλαρκ / Διακίνηση",de:"Stapler / Handling"},
  GroundsEquipment:{el:"Εξοπλισμός εξωτερικών χώρων",de:"Außengeräte"}, HandSaws:{el:"Πριόνια χειρός",de:"Handsägen"},
  HandlingEquipment:{el:"Εξοπλισμός διακίνησης",de:"Handlinggeräte"}, InstallationMaterials:{el:"Υλικά εγκατάστασης",de:"Installationsmaterial"},
  InstallationTools:{el:"Εργαλεία εγκατάστασης",de:"Installationswerkzeuge"}, LaddersAccess:{el:"Σκάλες / Πρόσβαση",de:"Leitern / Zugang"},
  LiftingRigging:{el:"Ανύψωση",de:"Heben / Anschlagen"}, Lighting:{el:"Φωτισμός",de:"Beleuchtung"},
  MaintenanceTools:{el:"Εργαλεία συντήρησης",de:"Wartungswerkzeuge"}, MaskingProtection:{el:"Κάλυψη / Προστασία",de:"Abdecken / Schutz"},
  MasonryTools:{el:"Εργαλεία τοιχοποιίας",de:"Mauerwerkzeuge"}, MeasuringWeighing:{el:"Μέτρηση / Ζύγιση",de:"Messen / Wiegen"},
  MixingEquipment:{el:"Εξοπλισμός ανάμειξης",de:"Mischgeräte"}, PackagingTools:{el:"Εργαλεία συσκευασίας",de:"Verpackungswerkzeuge"},
  PatientCare:{el:"Φροντίδα ασθενών",de:"Patientenpflege"}, PipeBendingCutting:{el:"Κάμψη / Κοπή σωλήνων",de:"Rohrbiegen / Schneiden"},
  PipeCuttingTools:{el:"Κοπή σωλήνων",de:"Rohrschneidwerkzeuge"}, PipeWorkingTools:{el:"Εργαλεία σωλήνων",de:"Rohrwerkzeuge"},
  PowerSaws:{el:"Ηλεκτρικά πριόνια",de:"Elektrosägen"}, RefrigerationTools:{el:"Εργαλεία ψύξης",de:"Kältewerkzeuge"},
  Routers:{el:"Ρούτερ",de:"Fräsen"}, SafetyEquipment:{el:"Εξοπλισμός ασφάλειας",de:"Sicherheitsausrüstung"},
  SandingFinishing:{el:"Λείανση / Φινίρισμα",de:"Schleifen / Finish"}, Scanners:{el:"Σαρωτές",de:"Scanner"}, ScannersPDAs:{el:"Σαρωτές / PDA",de:"Scanner / PDA"},
  ShelvingSystems:{el:"Ράφια",de:"Regalsysteme"}, SolderingWelding:{el:"Κόλληση / Συγκόλληση",de:"Löten / Schweißen"},
  SprayEquipment:{el:"Εξοπλισμός ψεκασμού",de:"Sprühgeräte"}, StorageTransport:{el:"Αποθήκευση / Μεταφορά",de:"Lagerung / Transport"},
  SurfacePreparation:{el:"Προετοιμασία επιφάνειας",de:"Oberflächenvorbereitung"}, SurgicalTools:{el:"Χειρουργικά εργαλεία",de:"Chirurgische Instrumente"},
  TransportEquipment:{el:"Εξοπλισμός μεταφοράς",de:"Transportgeräte"}, VehicleEquipment:{el:"Εξοπλισμός οχημάτων",de:"Fahrzeugausrüstung"},
  WeldingConsumables:{el:"Αναλώσιμα συγκόλλησης",de:"Schweißverbrauchsmaterial"}, WeldingGases:{el:"Αέρια συγκόλλησης",de:"Schweißgase"},
  WeldingMachines:{el:"Μηχανές συγκόλλησης",de:"Schweißgeräte"}, WeldingTools:{el:"Εργαλεία συγκόλλησης",de:"Schweißwerkzeuge"},
  CustomTools: { el: "Δικά μου εργαλεία", de: "Eigene Werkzeuge" }, General: { el: "Γενικά", de: "Allgemein" },
};
export const displayToolName = (name: string, language: Language) => {
  if (language === "en") return name;
  return (language === "el" ? el : de).reduce((out, [re, val]) => out.replace(re, val), name);
};
export const displayCategory = (name: string, language: Language) => language === "en" ? name : cats[name]?.[language] || name;
