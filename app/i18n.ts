import AsyncStorage from "./storage";
import { NativeModules, Platform } from "react-native";

export type Language = "en" | "el" | "de";

export const translations = {
  en: {
    appName: "ToolSync", appSubtitle: "Manage • Track • Control",
    assignTool: "Assign Tool", returnTool: "Return Tool", findTool: "Find Tool",
    items: "Items", inUse: "In Use", available: "Available", workers: "Workers",
    needsAttention: "Needs Attention", everythingGood: "Everything looks good.",
    more: "More", warehouse: "Warehouse", scan: "Scan", history: "History",
    exportPdf: "Export PDF", lowStock: "Low stock", qty: "Qty",
    inventory: "Inventory", searchPlaceholder: "Search tool, worker, location...",
    refreshFromCloud: "Refresh from Cloud", addAssignTools: "+ Add / Assign Tools",
    noToolsYet: "No tools yet", noResultsFound: "No results found", loading: "Loading...",
    saveChanges: "Save Changes", deleteTool: "Delete Tool", close: "Close",
    quantity: "Quantity", status: "Status",
    workerAssignments: "Active worker assignments", toolLines: "Tool Lines",
    totalQty: "Total Qty", noBorrowedTools: "No borrowed tools",
    returnAll: "↩️ Return All", copy: "Copy", delete: "Delete",
    workerOverview: "Worker Overview", assignedTools: "Assigned tools",
    broken: "Broken", missing: "Missing", edit: "Edit", return: "Return",
    addMoreTools: "+ Add More Tools",
    settings: "Settings", appPreferences: "App preferences and data control",
    companyName: "Company Name", saveSettings: "Save Settings", darkMode: "Dark Mode",
    account: "Account", loggedIn: "You are logged in.", logout: "Logout",
    addWorker: "👷 Add Worker", addWorkerHint: "Invite a worker to your company by email.",
    workerEmail: "Worker email", addWorkerButton: "Add Worker", adding: "Adding...",
    backup: "Backup", backupHint: "Export or import data.",
    exportBackup: "Export Backup", importBackup: "Import Backup",
    dangerZone: "Danger Zone", resetHint: "Reset deletes all local data.",
    resetApp: "Reset Application",
    welcomeBack: "Welcome back", createAccount: "Create your account",
    email: "Email", password: "Password", login: "Login", register: "Create Account",
    alreadyHaveAccount: "Already have an account? Login",
    continueWithoutLogin: "Continue without login",
    companyNamePlaceholder: "Company Name (e.g. Elektro GmbH)",
    saved: "Saved", error: "Error", success: "Success",
    cancel: "Cancel", confirm: "Confirm", back: "Back",
    language: "Language", selectLanguage: "Select Language", jobs: "Jobs", jobsToday: "Jobs today", jobTitle: "Job title", jobAddress: "Address / location", jobWorker: "Worker", jobDate: "Date (DD.MM.YYYY)", startTime: "From (07:00)", endTime: "To (15:30)", breakMinutes: "Break min", totalHours: "Total hours", workHours: "Work hours", exportExcel: "Export Excel", jobNotes: "What to do", takePhoto: "Take photo", addGallery: "Add from gallery", createJob: "Create job", comment: "Comment", send: "Send", markDone: "Mark done", reopen: "Reopen", deleteJob: "Delete job", deleteJobConfirm: "Delete this job with its photos and comments? This cannot be undone.", deleteJobFailed: "Could not delete the job. Check your connection and try again.", jobsHint: "Where to go, what to do, photos and comments.", categories: "Categories", all: "All", selected: "selected", save: "Save", assign: "Assign", total: "Total", outOfStock: "Out of Stock", lowStockStatus: "Low Stock", inStock: "In Stock", profession: "Profession", searchAddTool: "Search or add tool...", warehouseHint: "Smart warehouse management", scannerLimitTitle: "Scanner locked", scannerLimitMessage: "Your free scans are finished. Upgrade your plan to keep scanning tools.", scannerRemaining: "{remaining} scans left", scannerUnlimited: "Owner · Unlimited scans", scannerNoToolTitle: "No clear tool detected", scannerNoToolMessage: "Point the camera at one tool, fill the frame, and try again with good light.", scannerTimeoutTitle: "Scanner timed out", scannerTimeoutMessage: "The scan took too long and was stopped. Check your connection and try again.", startupErrorTitle: "Could not load the app", startupErrorMessage: "Loading your account took too long. Check your connection and try again.", retry: "Try again", plan: "Plan", planHint: "Trial and pricing. Billing is not active yet — pilot companies are set up personally.", viewPlans: "View Plans", exportCompanyData: "Export Company Data (Cloud)", themeHint: "Saved for the future theme system", clearSearch: "Clear search", assignToWorker: "Assign to Worker", returnToWarehouse: "Return to Warehouse", aiDetectedTool: "AI detected tool", addingToolsTo: "Adding tools to", addCustomTool: "Add Custom Tool", selectedTools: "Selected Tools", search: "Search", startTyping: "Start typing", noResults: "No results", tools: "Tools", open: "OPEN", lines: "Lines",
  },
  el: {
    appName: "ToolSync", appSubtitle: "Manage • Track • Control",
    assignTool: "Ανάθεση Εργαλείου", returnTool: "Επιστροφή Εργαλείου", findTool: "Εύρεση Εργαλείου",
    items: "Αντικείμενα", inUse: "Σε Χρήση", available: "Διαθέσιμα", workers: "Εργαζόμενοι",
    needsAttention: "Χρειάζεται Προσοχή", everythingGood: "Όλα είναι καλά.",
    more: "Περισσότερα", warehouse: "Αποθήκη", scan: "Σάρωση", history: "Ιστορικό",
    exportPdf: "Εξαγωγή PDF", lowStock: "Χαμηλό απόθεμα", qty: "Ποσ",
    inventory: "Απογραφή", searchPlaceholder: "Αναζήτηση εργαλείου, εργαζόμενου...",
    refreshFromCloud: "Ανανέωση από Cloud", addAssignTools: "+ Προσθήκη / Ανάθεση",
    noToolsYet: "Δεν υπάρχουν εργαλεία", noResultsFound: "Δεν βρέθηκαν αποτελέσματα", loading: "Φόρτωση...",
    saveChanges: "Αποθήκευση", deleteTool: "Διαγραφή", close: "Κλείσιμο",
    quantity: "Ποσότητα", status: "Κατάσταση",
    workerAssignments: "Ενεργές αναθέσεις", toolLines: "Γραμμές",
    totalQty: "Συνολική Ποσ.", noBorrowedTools: "Δεν υπάρχουν δανεισμένα",
    returnAll: "↩️ Επιστροφή Όλων", copy: "Αντιγραφή", delete: "Διαγραφή",
    workerOverview: "Επισκόπηση Εργαζόμενου", assignedTools: "Ανατεθειμένα εργαλεία",
    broken: "Χαλασμένο", missing: "Λείπει", edit: "Επεξεργασία", return: "Επιστροφή",
    addMoreTools: "+ Προσθήκη Εργαλείων",
    settings: "Ρυθμίσεις", appPreferences: "Προτιμήσεις εφαρμογής",
    companyName: "Όνομα Εταιρείας", saveSettings: "Αποθήκευση", darkMode: "Σκοτεινή Λειτουργία",
    account: "Λογαριασμός", loggedIn: "Είστε συνδεδεμένοι.", logout: "Αποσύνδεση",
    addWorker: "👷 Προσθήκη Εργαζόμενου", addWorkerHint: "Προσκαλέστε εργαζόμενο με email.",
    workerEmail: "Email εργαζόμενου", addWorkerButton: "Προσθήκη", adding: "Προσθήκη...",
    backup: "Αντίγραφο Ασφαλείας", backupHint: "Εξαγωγή ή εισαγωγή δεδομένων.",
    exportBackup: "Εξαγωγή", importBackup: "Εισαγωγή",
    dangerZone: "Επικίνδυνη Ζώνη", resetHint: "Διαγράφει όλα τα τοπικά δεδομένα.",
    resetApp: "Επαναφορά Εφαρμογής",
    welcomeBack: "Καλώς ήρθατε", createAccount: "Δημιουργία λογαριασμού",
    email: "Email", password: "Κωδικός", login: "Σύνδεση", register: "Δημιουργία Λογαριασμού",
    alreadyHaveAccount: "Έχετε λογαριασμό; Σύνδεση",
    continueWithoutLogin: "Συνέχεια χωρίς σύνδεση",
    companyNamePlaceholder: "Όνομα εταιρείας",
    saved: "Αποθηκεύτηκε", error: "Σφάλμα", success: "Επιτυχία",
    cancel: "Ακύρωση", confirm: "Επιβεβαίωση", back: "Πίσω",
    language: "Γλώσσα", selectLanguage: "Επιλογή Γλώσσας", jobs: "Δουλειές", jobsToday: "Δουλειές σήμερα", jobTitle: "Τίτλος δουλειάς", jobAddress: "Διεύθυνση / μέρος", jobWorker: "Εργάτης", jobDate: "Ημερομηνία (ΗΗ.ΜΜ.ΕΕΕΕ)", startTime: "Από (07:00)", endTime: "Έως (15:30)", breakMinutes: "Διάλειμμα λεπτά", totalHours: "Σύνολο ωρών", workHours: "Ώρες εργασίας", exportExcel: "Εξαγωγή Excel", jobNotes: "Τι πρέπει να κάνει", takePhoto: "Βγάλε φωτογραφία", addGallery: "Από gallery", createJob: "Δημιουργία δουλειάς", comment: "Σχόλιο", send: "Στείλε", markDone: "Έγινε", reopen: "Άνοιξε ξανά", deleteJob: "Διαγραφή δουλειάς", deleteJobConfirm: "Να διαγραφεί αυτή η δουλειά μαζί με τις φωτογραφίες και τα σχόλιά της; Δεν γίνεται επαναφορά.", deleteJobFailed: "Η δουλειά δεν διαγράφηκε. Έλεγξε τη σύνδεσή σου και δοκίμασε ξανά.", jobsHint: "Πού πάει, τι κάνει, φωτογραφίες και σχόλια.", categories: "Κατηγορίες", all: "Όλα", selected: "επιλεγμένα", save: "Αποθήκευση", assign: "Ανάθεση", total: "Σύνολο", outOfStock: "Εκτός αποθέματος", lowStockStatus: "Χαμηλό απόθεμα", inStock: "Σε απόθεμα", profession: "Επάγγελμα", searchAddTool: "Αναζήτηση ή προσθήκη εργαλείου...", warehouseHint: "Έξυπνη διαχείριση αποθήκης", scannerLimitTitle: "Ο scanner κλείδωσε", scannerLimitMessage: "Τα δωρεάν σκαναρίσματά σου τελείωσαν. Αναβάθμισε το πακέτο σου για να συνεχίσεις να σκανάρεις εργαλεία.", scannerRemaining: "Απομένουν {remaining} σκαναρίσματα", scannerUnlimited: "Ιδιοκτήτης · Απεριόριστα σκαναρίσματα", scannerNoToolTitle: "Δεν αναγνωρίστηκε καθαρά εργαλείο", scannerNoToolMessage: "Στόχευσε ένα εργαλείο, γέμισε το πλαίσιο και δοκίμασε ξανά με καλό φως.", scannerTimeoutTitle: "Ο scanner άργησε πολύ", scannerTimeoutMessage: "Η σάρωση άργησε πολύ και σταμάτησε. Έλεγξε τη σύνδεσή σου και δοκίμασε ξανά.", startupErrorTitle: "Η εφαρμογή δεν φόρτωσε", startupErrorMessage: "Η φόρτωση του λογαριασμού άργησε πολύ. Έλεγξε τη σύνδεσή σου και δοκίμασε ξανά.", retry: "Δοκίμασε ξανά", plan: "Πακέτο", planHint: "Δοκιμή και τιμές. Η χρέωση δεν είναι ακόμα ενεργή — οι πρώτες εταιρείες στήνονται προσωπικά.", viewPlans: "Δες τα πακέτα", exportCompanyData: "Εξαγωγή δεδομένων εταιρείας (Cloud)", themeHint: "Αποθηκεύεται για το μελλοντικό σύστημα εμφάνισης", clearSearch: "Καθαρισμός αναζήτησης", assignToWorker: "Ανάθεση σε εργάτη", returnToWarehouse: "Επιστροφή στην αποθήκη", aiDetectedTool: "Εργαλείο που αναγνώρισε το AI", addingToolsTo: "Προσθήκη εργαλείων σε", addCustomTool: "Προσθήκη δικού μου εργαλείου", selectedTools: "Επιλεγμένα εργαλεία", search: "Αναζήτηση", startTyping: "Ξεκίνα να γράφεις", noResults: "Δεν βρέθηκαν αποτελέσματα", tools: "Εργαλεία", open: "ΑΝΟΙΧΤΟ", lines: "Γραμμές",
  },
  de: {
    appName: "ToolSync", appSubtitle: "Manage • Track • Control",
    assignTool: "Werkzeug zuweisen", returnTool: "Werkzeug zurückgeben", findTool: "Werkzeug suchen",
    items: "Artikel", inUse: "In Verwendung", available: "Verfügbar", workers: "Mitarbeiter",
    needsAttention: "Aufmerksamkeit erforderlich", everythingGood: "Alles in Ordnung.",
    more: "Mehr", warehouse: "Lager", scan: "Scannen", history: "Verlauf",
    exportPdf: "PDF exportieren", lowStock: "Niedriger Bestand", qty: "Menge",
    inventory: "Inventar", searchPlaceholder: "Werkzeug, Mitarbeiter suchen...",
    refreshFromCloud: "Aus Cloud aktualisieren", addAssignTools: "+ Hinzufügen / Zuweisen",
    noToolsYet: "Noch keine Werkzeuge", noResultsFound: "Keine Ergebnisse", loading: "Laden...",
    saveChanges: "Änderungen speichern", deleteTool: "Werkzeug löschen", close: "Schließen",
    quantity: "Menge", status: "Status",
    workerAssignments: "Aktive Zuweisungen", toolLines: "Werkzeugzeilen",
    totalQty: "Gesamt", noBorrowedTools: "Keine ausgeliehenen Werkzeuge",
    returnAll: "↩️ Alle zurückgeben", copy: "Kopieren", delete: "Löschen",
    workerOverview: "Mitarbeiterübersicht", assignedTools: "Zugewiesene Werkzeuge",
    broken: "Defekt", missing: "Fehlt", edit: "Bearbeiten", return: "Zurückgeben",
    addMoreTools: "+ Werkzeuge hinzufügen",
    settings: "Einstellungen", appPreferences: "App-Einstellungen",
    companyName: "Firmenname", saveSettings: "Speichern", darkMode: "Dunkelmodus",
    account: "Konto", loggedIn: "Sie sind angemeldet.", logout: "Abmelden",
    addWorker: "👷 Mitarbeiter hinzufügen", addWorkerHint: "Mitarbeiter per E-Mail einladen.",
    workerEmail: "Mitarbeiter E-Mail", addWorkerButton: "Hinzufügen", adding: "Hinzufügen...",
    backup: "Datensicherung", backupHint: "Daten exportieren oder importieren.",
    exportBackup: "Exportieren", importBackup: "Importieren",
    dangerZone: "Gefahrenzone", resetHint: "Löscht alle lokalen Daten.",
    resetApp: "App zurücksetzen",
    welcomeBack: "Willkommen zurück", createAccount: "Konto erstellen",
    email: "E-Mail", password: "Passwort", login: "Anmelden", register: "Konto erstellen",
    alreadyHaveAccount: "Haben Sie ein Konto? Anmelden",
    continueWithoutLogin: "Ohne Anmeldung fortfahren",
    companyNamePlaceholder: "Firmenname (z.B. Elektro GmbH)",
    saved: "Gespeichert", error: "Fehler", success: "Erfolg",
    cancel: "Abbrechen", confirm: "Bestätigen", back: "Zurück",
    language: "Sprache", selectLanguage: "Sprache auswählen", jobs: "Aufträge", jobsToday: "Aufträge heute", jobTitle: "Auftragstitel", jobAddress: "Adresse / Ort", jobWorker: "Mitarbeiter", jobDate: "Datum (TT.MM.JJJJ)", startTime: "Von (07:00)", endTime: "Bis (15:30)", breakMinutes: "Pause Min.", totalHours: "Gesamtstunden", workHours: "Arbeitsstunden", exportExcel: "Excel exportieren", jobNotes: "Was zu tun ist", takePhoto: "Foto aufnehmen", addGallery: "Aus Galerie", createJob: "Auftrag erstellen", comment: "Kommentar", send: "Senden", markDone: "Erledigt", reopen: "Wieder öffnen", deleteJob: "Auftrag löschen", deleteJobConfirm: "Diesen Auftrag mit Fotos und Kommentaren löschen? Das kann nicht rückgängig gemacht werden.", deleteJobFailed: "Der Auftrag konnte nicht gelöscht werden. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.", jobsHint: "Wohin, was zu tun ist, Fotos und Kommentare.", categories: "Kategorien", all: "Alle", selected: "ausgewählt", save: "Speichern", assign: "Zuweisen", total: "Gesamt", outOfStock: "Nicht auf Lager", lowStockStatus: "Wenig Bestand", inStock: "Auf Lager", profession: "Beruf", searchAddTool: "Werkzeug suchen oder hinzufügen...", warehouseHint: "Intelligente Lagerverwaltung", scannerLimitTitle: "Scanner gesperrt", scannerLimitMessage: "Ihre kostenlosen Scans sind aufgebraucht. Upgraden Sie Ihr Paket, um weiter Werkzeuge zu scannen.", scannerRemaining: "Noch {remaining} Scans übrig", scannerUnlimited: "Inhaber · Unbegrenzte Scans", scannerNoToolTitle: "Kein Werkzeug klar erkannt", scannerNoToolMessage: "Richten Sie die Kamera auf ein Werkzeug, füllen Sie den Rahmen und versuchen Sie es bei gutem Licht erneut.", scannerTimeoutTitle: "Scanner hat zu lange gedauert", scannerTimeoutMessage: "Der Scan hat zu lange gedauert und wurde gestoppt. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.", startupErrorTitle: "App konnte nicht laden", startupErrorMessage: "Das Laden Ihres Kontos hat zu lange gedauert. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.", retry: "Erneut versuchen", plan: "Paket", planHint: "Test und Preise. Die Abrechnung ist noch nicht aktiv — Pilotfirmen werden persönlich eingerichtet.", viewPlans: "Pakete ansehen", exportCompanyData: "Firmendaten exportieren (Cloud)", themeHint: "Für das zukünftige Design-System gespeichert", clearSearch: "Suche löschen", assignToWorker: "Mitarbeiter zuweisen", returnToWarehouse: "Ins Lager zurückgeben", aiDetectedTool: "Von KI erkanntes Werkzeug", addingToolsTo: "Werkzeuge hinzufügen für", addCustomTool: "Eigenes Werkzeug hinzufügen", selectedTools: "Ausgewählte Werkzeuge", search: "Suche", startTyping: "Tippen beginnen", noResults: "Keine Ergebnisse", tools: "Werkzeuge", open: "OFFEN", lines: "Zeilen",
  },
};

const LANGUAGE_KEY = "mytools-language";

const getDeviceLanguage = (): Language => {
  const locale = Platform.OS === "web"
    ? (typeof navigator !== "undefined" ? navigator.language || "en" : "en")
    : Platform.OS === "ios"
    ? NativeModules.SettingsManager?.settings?.AppleLocale || NativeModules.SettingsManager?.settings?.AppleLanguages?.[0] || "en"
    : NativeModules.I18nManager?.localeIdentifier || "en";
  if (locale.startsWith("el")) return "el";
  if (locale.startsWith("de")) return "de";
  return "en";
};

export const loadLanguage = async () => {
  const saved = await AsyncStorage.getItem(LANGUAGE_KEY);
  const lang = (saved === "en" || saved === "el" || saved === "de") ? saved as Language : getDeviceLanguage();
  const { useToolStore } = require("../toolStore");
  useToolStore.getState().setLanguage(lang);
};

export const setLanguage = async (lang: Language) => {
  await AsyncStorage.setItem(LANGUAGE_KEY, lang);
  const { useToolStore } = require("../toolStore");
  useToolStore.getState().setLanguage(lang);
};

export const getLanguage = (): Language => {
  const { useToolStore } = require("../toolStore");
  return useToolStore.getState().language;
};

// Κύρια συνάρτηση μετάφρασης — παίρνει γλώσσα από Zustand
export const t = (key: keyof typeof translations.en): string => {
  const { useToolStore } = require("../toolStore");
  const lang = useToolStore.getState().language as Language;
  return translations[lang]?.[key] || translations.en[key] || key;
};

// Hook για χρήση σε components — εξασφαλίζει re-render
export const useTranslation = () => {
  const { useToolStore } = require("../toolStore");
  const language = useToolStore((state: any) => state.language) as Language;
  const tr = (key: keyof typeof translations.en): string => {
    return translations[language]?.[key] || translations.en[key] || key;
  };
  return { t: tr, language };
};

export default translations;