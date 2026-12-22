import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Locale = "it" | "en";

type Dict = Record<string, string>;

const STORAGE_KEY = "bloom-tagging-locale";

const it: Dict = {
  "app.name": "Bloom Tagging",
  "app.adminBadge": "Admin",
  "nav.bloom": "Guida Bloom",
  "nav.myQuestions": "Le mie domande",
  "nav.admin": "Pannello admin",
  "nav.progress": "Stato etichettatura",
  "nav.analysis": "Affidabilità",
  "nav.import": "Carica CSV",
  "nav.assign": "Assegna domande",
  "nav.users": "Gestione utenti",
  "nav.toggles": "Flag domande",
  "nav.taggerView": "Vai alle domande",
  "nav.settings": "Impostazioni",
  "nav.switchRole": "Cambia ruolo",
  "nav.logout": "Esci",
  "nav.more": "Gestione",
  "nav.menu": "Menu",
  "lang.it": "IT",
  "lang.en": "EN",
  "lang.label": "Lingua",
  "role.admin": "Admin",
  "role.tagger": "Tagger",

  "login.title": "Accedi",
  "login.subtitle": "Etichetta le domande con la tassonomia di Bloom.",
  "login.email": "Email",
  "login.password": "Password",
  "login.submit": "Accedi",
  "login.submitting": "Accesso in corso…",
  "login.error": "Email o password non validi.",

  "tagger.listTitle": "Le mie domande da etichettare",
  "tagger.progressSummary": "{done} di {total} completate ({pct}%)",
  "tagger.continue": "Continua a etichettare",
  "tagger.status": "Stato",
  "tagger.question": "Domanda",
  "tagger.errorRate": "Tasso di errore",
  "tagger.errorRateHint":
    "Quota di risposte non corrette sulla domanda (errori / risposte).",
  "tagger.responses": "Numero di risposte",
  "tagger.responsesShort": "Risposte",
  "tagger.errorRateShort": "Errore",
  "tagger.open": "Apri",
  "tagger.empty": "Nessuna domanda assegnata ancora.",
  "tagger.pending": "In attesa",
  "tagger.done": "Fatta",
  "tagger.backList": "← Le mie domande",
  "tagger.options": "Opzioni",
  "tagger.correctPct": "Corrette",
  "tagger.progress": "Avanzamento",
  "tagger.progressDetail": "Domanda {current}/{remaining}",
  "tagger.progressDone": "{done}/{total} fatte",
  "tagger.bloomLevel": "Tassonomia di Bloom rivista",
  "tagger.bloomRevised": "Anderson & Krathwohl, 2001",
  "tagger.notes": "Note (opzionale)",
  "tagger.toggles": "Flag",
  "tagger.togglesEmpty": "Nessun flag attivo. L’admin può attivarli da Gestione → Flag domande.",
  "tagger.previous": "Precedente",
  "tagger.next": "Successiva",
  "tagger.back": "Indietro",
  "tagger.save": "Salva",
  "tagger.saveNext": "Salva e avanti",
  "tagger.saveDone": "Salva e segna come fatta",
  "tagger.saving": "Salvataggio…",
  "tagger.selectBloom": "Seleziona un livello di Bloom prima di salvare.",
  "tagger.notFound": "Assegnazione non trovata.",

  "tour.title": "Prima etichettatura",
  "tour.badge": "Passo {step} di {total}",
  "tour.skip": "Salta",
  "tour.next": "Avanti",
  "tour.start": "Inizia a etichettare",
  "tour.revisedNote":
    "Usiamo la tassonomia rivista (verbi: Ricordare → Creare). Approfondisci in",
  "tour.step1":
    "Benvenuto. Per ogni domanda assegnerai un livello della tassonomia di Bloom rivista (Anderson & Krathwohl, 2001): sei processi cognitivi, dal recupero di conoscenza alla creazione.",
  "tour.step2":
    "In alto: Precedente | Salva | Successiva. Il salvataggio richiede un livello Bloom selezionato.",
  "tour.step3":
    "Nella riga centrale: a sinistra la domanda e le opzioni; a destra i livelli Bloom rivisti 1–6.",
  "tour.step4":
    "Nella riga in basso: a sinistra i toggle (es. “Libro aggiuntivo”), a destra le note opzionali.",
  "tour.step5":
    "Usa il toggle “Libro aggiuntivo” quando la domanda proviene dal libro aggiuntivo, poi salva e passa alla successiva.",

  "bloomGuide.title": "Guida alla tassonomia di Bloom",
  "bloomGuide.subtitle":
    "Usa questa pagina come riferimento mentre etichetti le domande. Qui trovi i sei livelli (revisione di Anderson & Krathwohl), esempi e fonti.",
  "bloomGuide.whatTitle": "Cos’è",
  "bloomGuide.whatBody":
    "La tassonomia di Bloom organizza gli obiettivi cognitivi dal recupero di conoscenze fino alla creazione di prodotti nuovi. Nella revisione del 2001 i livelli sono verbi: Ricordare, Comprendere, Applicare, Analizzare, Valutare, Creare.",
  "bloomGuide.howBody":
    "Quando etichetti, chiediti: quale processo mentale deve attivare principalmente lo studente per rispondere correttamente? Non confondere la difficoltà empirica (tasso di errore) con il livello cognitivo: una domanda “Ricordare” può essere difficile se i contenuti sono poco noti.",
  "bloomGuide.imageAlt":
    "Piramide della tassonomia di Bloom rivista, dai livelli 1 a 6",
  "bloomGuide.imageCaption":
    "Figura: gerarchia cognitiva (revisione Anderson & Krathwohl, 2001).",
  "bloomGuide.levelsTitle": "I sei livelli",
  "bloomGuide.levelsSubtitle":
    "Ogni scheda ha una breve definizione e un esempio di domanda in stile esame.",
  "bloomGuide.exampleLabel": "Esempio di domanda",
  "bloomGuide.example.REMEMBER":
    "Secondo Cannon, le emozioni sono indipendenti dalle modificazioni viscerali: vero o falso rispetto alle opzioni date?",
  "bloomGuide.example.UNDERSTAND":
    "In che modo l’affaticamento da compassione si distingue dal burnout? Scegli la definizione corretta.",
  "bloomGuide.example.APPLY":
    "In uno scenario clinico, quale strategia useresti per ridurre il rischio di affaticamento da compassione?",
  "bloomGuide.example.ANALYZE":
    "Quale relazione collega attivazione fisiologica, etichetta cognitiva e vissuto emotivo nelle teorie presentate?",
  "bloomGuide.example.EVALUATE":
    "Quale teoria spiega meglio il caso descritto? Giustifica la scelta rispetto ai criteri del testo.",
  "bloomGuide.example.CREATE":
    "Proponi un breve protocollo formativo per prevenire l’affaticamento da compassione in un team sanitario.",
  "bloomGuide.tipsTitle": "Suggerimenti per l’etichettatura",
  "bloomGuide.tip1":
    "Guarda il verbo implicito nella domanda (ricordare un fatto, interpretare, applicare una procedura, confrontare, giudicare, produrre).",
  "bloomGuide.tip2":
    "Se la domanda richiede solo riconoscimento di una definizione, è tipicamente Ricordare/Comprendere; se richiede uso in un contesto nuovo, punta ad Applicare o oltre.",
  "bloomGuide.tip3":
    "In caso di dubbio tra due livelli adiacenti, scegli quello più alto solo se è davvero necessario per rispondere; lascia una nota breve.",
  "bloomGuide.refsTitle": "Riferimenti",

  "settings.title": "Impostazioni",
  "settings.subtitle": "Lingua, profilo, password e ruolo attivo.",
  "settings.language": "Lingua",
  "settings.languageHint": "Scegli la lingua dell’interfaccia.",
  "settings.activeRole": "Ruolo attivo",
  "settings.activeRoleHint":
    "Se hai più ruoli, scegli quale interfaccia usare adesso.",
  "settings.singleRole": "Ruolo assegnato: {role}",
  "settings.passwordSection": "Cambia password",
  "settings.oldPassword": "Password attuale",
  "settings.newPassword": "Nuova password",
  "settings.confirmPassword": "Conferma password",
  "settings.save": "Salva",
  "settings.saved": "Impostazioni salvate.",
  "settings.passwordMismatch": "Le password non coincidono.",
  "settings.passwordShort": "La password deve avere almeno 8 caratteri.",

  "analysis.title": "Affidabilità e correlazioni",
  "analysis.subtitle":
    "Accordo tra tagger (Cohen κ) e relazione tra livello Bloom e tasso di errore.",
  "analysis.tagged": "Tag Bloom",
  "analysis.multiTagged": "Domande multi-rater",
  "analysis.meanKappa": "κ medio",
  "analysis.pairs": "Coppie",
  "analysis.kappaTitle": "Cohen’s kappa (a coppie)",
  "analysis.kappaHint":
    "Calcolato sulle domande etichettate da entrambi i tagger. κ≈1 accordo alto, κ≈0 accordo da caso, κ<0 disaccordo sistematico.",
  "analysis.kappaEmpty":
    "Servono almeno due tagger sulla stessa domanda per calcolare κ.",
  "analysis.pair": "Coppia",
  "analysis.agreement": "Accordo esatto",
  "analysis.nHint": "N = numero di domande in comune usate nel calcolo.",
  "analysis.corrTitle": "Bloom ↔ tasso di errore",
  "analysis.corrHint":
    "Correlazione tra livello Bloom medio (1=Ricordare … 6=Creare) e tasso di errore della domanda.",
  "analysis.pearson": "Pearson r",
  "analysis.spearman": "Spearman ρ",

  "bloom.REMEMBER": "Ricordare",
  "bloom.UNDERSTAND": "Comprendere",
  "bloom.APPLY": "Applicare",
  "bloom.ANALYZE": "Analizzare",
  "bloom.EVALUATE": "Valutare",
  "bloom.CREATE": "Creare",
  "bloom.REMEMBER.desc":
    "Recuperare, riconoscere e richiamare conoscenze rilevanti dalla memoria a lungo termine.",
  "bloom.UNDERSTAND.desc":
    "Costruire significato: interpretare, esemplificare, classificare, riassumere, inferire, confrontare, spiegare.",
  "bloom.APPLY.desc":
    "Eseguire o usare una procedura in una situazione nota o nuova (eseguire / implementare).",
  "bloom.ANALYZE.desc":
    "Scomporre in parti e cogliere relazioni (differenziare, organizzare, attribuire).",
  "bloom.EVALUATE.desc":
    "Giudicare in base a criteri e standard (verificare, criticare).",
  "bloom.CREATE.desc":
    "Riassemblare elementi in un insieme nuovo o produrre qualcosa di originale (generare, pianificare, produrre).",

  "admin.progressTitle": "Stato etichettatura",
  "admin.progressSubtitle": "Monitora quanto hanno avanzato i tagger.",
  "admin.questions": "Domande",
  "admin.assignments": "Assegnazioni",
  "admin.taggers": "Tagger",
  "admin.tagger": "Tagger",
  "admin.done": "Fatte",
  "admin.pending": "In sospeso",
  "admin.total": "Totale",
  "admin.pct": "%",
  "admin.lastUpdate": "Ultimo aggiornamento",
  "admin.noTaggers": "Nessun tagger ancora. Crea utenti, poi assegna domande.",

  "admin.importTitle": "Carica domande da CSV",
  "admin.importSubtitle":
    "Carica questions_for_human_review.csv (con colonne corso/quiz). Le domande esistenti vengono aggiornate per question_id.",
  "admin.csvFile": "File CSV",
  "admin.selected": "Selezionato: {name}",
  "admin.importing": "Importazione…",
  "admin.importSuccess":
    "Aggiornate {questions} domande, {courses} nuovi corsi, {quizzes} nuovi quiz.",
  "admin.importErrors": "{count} errore/i",

  "admin.usersTitle": "Gestione utenti",
  "admin.usersSubtitle":
    "Crea utenti, assegna uno o più ruoli e reimposta le password.",
  "admin.name": "Nome",
  "admin.email": "Email",
  "admin.password": "Password",
  "admin.role": "Ruolo",
  "admin.roles": "Ruoli disponibili",
  "admin.rolesHint":
    "Gli admin ricevono anche il ruolo tagger, così possono etichettare e cambiare vista.",
  "admin.createUser": "Crea utente",
  "admin.userCreated": "Utente creato.",
  "admin.userUpdated": "Utente aggiornato.",
  "admin.edit": "Modifica",
  "admin.cancel": "Annulla",
  "admin.roleTagger": "tagger",
  "admin.roleAdmin": "admin",

  "admin.assignTitle": "Assegna domande ai tagger",
  "admin.assignSubtitle":
    "Seleziona uno o più tagger e assegna domande scelte, più corsi o più quiz.",
  "admin.assignBy": "Assegna per",
  "admin.assignQuestions": "Domande selezionate",
  "admin.assignCourse": "Corsi",
  "admin.assignQuiz": "Quiz / esami",
  "admin.course": "Corso",
  "admin.quiz": "Quiz",
  "admin.taggersSelect": "Tagger",
  "admin.coursesSelect": "Corsi",
  "admin.quizzesSelect": "Quiz",
  "admin.selectAll": "Seleziona tutti",
  "admin.clearSelection": "Deseleziona",
  "admin.assignPreview":
    "{questions} domanda/e × {taggers} tagger = assegnazioni da creare",
  "admin.noCourses": "Nessun corso disponibile.",
  "admin.noQuizzes": "Nessun quiz disponibile.",
  "admin.assign": "Assegna",
  "admin.assignSelf": "Aggiungi me",
  "admin.assigning": "Assegnazione…",
  "admin.assignResult":
    "Create {created} assegnazioni ({questions} domande × {taggers} tagger). Saltate {skipped} (già presenti).",
  "admin.selectTagger": "Seleziona almeno un tagger.",
  "admin.noQuestions": "Nessuna domanda da assegnare.",
  "admin.filterQuestions": "Filtra domande",
  "admin.searchPlaceholder": "Cerca nel testo della domanda…",
  "admin.selectedCount": "Selezionate {selected} / mostrate {showing}",

  "admin.togglesTitle": "Flag domande",
  "admin.togglesSubtitle":
    "Scegli quali flag mostrare ai tagger (es. Libro aggiuntivo). Solo quelli attivi compaiono in etichettatura.",
  "admin.togglesAdd": "Nuovo flag",
  "admin.togglesLabelPlaceholder": "es. Libro aggiuntivo",
  "admin.togglesCreate": "Crea",
  "admin.togglesCreated": "Flag creato.",
  "admin.togglesDeleted": "Flag eliminato.",
  "admin.togglesDeleteConfirm": "Eliminare il flag “{label}”?",
  "admin.togglesActive": "Attivo",
  "admin.togglesActiveAria": "Attiva {label}",
  "admin.togglesLabel": "Etichetta",
  "admin.togglesKey": "Chiave",
  "admin.togglesDelete": "Elimina",
  "admin.togglesEmpty": "Nessun flag definito.",

  "pagination.prev": "Precedente",
  "pagination.next": "Successiva",
  "pagination.page": "Pagina {page} / {pages}",
  "pagination.range": "{from}–{to} di {total}",

  "error.generic": "Si è verificato un errore imprevisto.",
  "error.notFound": "La pagina richiesta non è stata trovata.",
  "error.title": "Errore",
};

const en: Dict = {
  "app.name": "Bloom Tagging",
  "app.adminBadge": "Admin",
  "nav.bloom": "Bloom guide",
  "nav.myQuestions": "My questions",
  "nav.admin": "Admin panel",
  "nav.progress": "Tagging progress",
  "nav.analysis": "Reliability",
  "nav.import": "Upload CSV",
  "nav.assign": "Assign questions",
  "nav.users": "Manage users",
  "nav.toggles": "Question flags",
  "nav.taggerView": "Go to questions",
  "nav.settings": "Settings",
  "nav.switchRole": "Switch role",
  "nav.logout": "Logout",
  "nav.more": "Manage",
  "nav.menu": "Menu",
  "lang.it": "IT",
  "lang.en": "EN",
  "lang.label": "Language",
  "role.admin": "Admin",
  "role.tagger": "Tagger",

  "login.title": "Sign in",
  "login.subtitle": "Tag assessment items with Bloom's taxonomy.",
  "login.email": "Email",
  "login.password": "Password",
  "login.submit": "Sign in",
  "login.submitting": "Signing in…",
  "login.error": "Invalid email or password.",

  "tagger.listTitle": "My questions to tag",
  "tagger.progressSummary": "{done} of {total} done ({pct}%)",
  "tagger.continue": "Continue tagging",
  "tagger.status": "Status",
  "tagger.question": "Question",
  "tagger.errorRate": "Error rate",
  "tagger.errorRateHint":
    "Share of non-correct student answers on this item (errors / responses).",
  "tagger.responses": "Number of responses",
  "tagger.responsesShort": "Responses",
  "tagger.errorRateShort": "Error",
  "tagger.open": "Open",
  "tagger.empty": "No questions assigned yet.",
  "tagger.pending": "Pending",
  "tagger.done": "Done",
  "tagger.backList": "← My questions",
  "tagger.options": "Options",
  "tagger.correctPct": "Correct",
  "tagger.progress": "Progress",
  "tagger.progressDetail": "Question {current}/{remaining}",
  "tagger.progressDone": "{done}/{total} done",
  "tagger.bloomLevel": "Revised Bloom taxonomy",
  "tagger.bloomRevised": "Anderson & Krathwohl, 2001",
  "tagger.notes": "Notes (optional)",
  "tagger.toggles": "Flags",
  "tagger.togglesEmpty": "No active flags. An admin can enable them under Manage → Question flags.",
  "tagger.previous": "Previous",
  "tagger.next": "Next",
  "tagger.back": "Back",
  "tagger.save": "Save",
  "tagger.saveNext": "Save & next",
  "tagger.saveDone": "Save & mark done",
  "tagger.saving": "Saving…",
  "tagger.selectBloom": "Select a Bloom level before saving.",
  "tagger.notFound": "Assignment not found.",

  "tour.title": "First-time tagging",
  "tour.badge": "Step {step} of {total}",
  "tour.skip": "Skip",
  "tour.next": "Next",
  "tour.start": "Start tagging",
  "tour.revisedNote":
    "We use the revised taxonomy (verbs: Remember → Create). Read more in",
  "tour.step1":
    "Welcome. For each question you will assign a level from the revised Bloom taxonomy (Anderson & Krathwohl, 2001): six cognitive processes from retrieving knowledge to creating.",
  "tour.step2":
    "Top bar: Previous | Save | Next. Saving requires a selected Bloom level.",
  "tour.step3":
    "Middle row: question and options on the left; revised Bloom levels 1–6 on the right.",
  "tour.step4":
    "Bottom row: toggles on the left (e.g. “Libro aggiuntivo”), optional notes on the right.",
  "tour.step5":
    "Use the “Libro aggiuntivo” toggle when the question comes from the supplementary book, then save and go next.",

  "bloomGuide.title": "Bloom’s taxonomy guide",
  "bloomGuide.subtitle":
    "Use this page as a reference while tagging. It covers the six revised levels, worked examples, and sources.",
  "bloomGuide.whatTitle": "What it is",
  "bloomGuide.whatBody":
    "Bloom’s taxonomy organizes cognitive objectives from retrieving knowledge to creating new products. In the 2001 revision the levels are verbs: Remember, Understand, Apply, Analyze, Evaluate, Create.",
  "bloomGuide.howBody":
    "When tagging, ask: which mental process must the student mainly activate to answer correctly? Do not confuse empirical difficulty (error rate) with cognitive level: a Remember item can still be hard if the content is unfamiliar.",
  "bloomGuide.imageAlt":
    "Pyramid of the revised Bloom taxonomy, levels 1 to 6",
  "bloomGuide.imageCaption":
    "Figure: cognitive hierarchy (Anderson & Krathwohl revision, 2001).",
  "bloomGuide.levelsTitle": "The six levels",
  "bloomGuide.levelsSubtitle":
    "Each card has a short definition and a sample exam-style question.",
  "bloomGuide.exampleLabel": "Sample question",
  "bloomGuide.example.REMEMBER":
    "According to Cannon, emotions are independent of visceral changes: which option matches the taught definition?",
  "bloomGuide.example.UNDERSTAND":
    "How does compassion fatigue differ from burnout? Choose the correct definition.",
  "bloomGuide.example.APPLY":
    "In a clinical scenario, which strategy would you use to reduce the risk of compassion fatigue?",
  "bloomGuide.example.ANALYZE":
    "Which relationship links physiological arousal, cognitive labeling, and emotional experience in the theories presented?",
  "bloomGuide.example.EVALUATE":
    "Which theory best explains the case? Justify the choice against the criteria in the text.",
  "bloomGuide.example.CREATE":
    "Propose a short training protocol to prevent compassion fatigue in a healthcare team.",
  "bloomGuide.tipsTitle": "Tagging tips",
  "bloomGuide.tip1":
    "Look at the implied verb (recall a fact, interpret, apply a procedure, compare, judge, produce).",
  "bloomGuide.tip2":
    "If the item only asks to recognize a definition, it is usually Remember/Understand; if it requires use in a new context, lean toward Apply or higher.",
  "bloomGuide.tip3":
    "If torn between two adjacent levels, pick the higher one only when it is truly required; leave a short note.",
  "bloomGuide.refsTitle": "References",

  "settings.title": "Settings",
  "settings.subtitle": "Language, profile, password, and active role.",
  "settings.language": "Language",
  "settings.languageHint": "Choose the interface language.",
  "settings.activeRole": "Active role",
  "settings.activeRoleHint":
    "If you have multiple roles, choose which interface to use now.",
  "settings.singleRole": "Assigned role: {role}",
  "settings.passwordSection": "Change password",
  "settings.oldPassword": "Current password",
  "settings.newPassword": "New password",
  "settings.confirmPassword": "Confirm password",
  "settings.save": "Save",
  "settings.saved": "Settings saved.",
  "settings.passwordMismatch": "Passwords do not match.",
  "settings.passwordShort": "Password must be at least 8 characters.",

  "analysis.title": "Reliability and correlations",
  "analysis.subtitle":
    "Inter-rater agreement (Cohen’s κ) and Bloom level vs error-rate relationships.",
  "analysis.tagged": "Bloom tags",
  "analysis.multiTagged": "Multi-rater items",
  "analysis.meanKappa": "Mean κ",
  "analysis.pairs": "Pairs",
  "analysis.kappaTitle": "Pairwise Cohen’s kappa",
  "analysis.kappaHint":
    "Computed on items tagged by both raters. κ≈1 high agreement, κ≈0 chance, κ<0 systematic disagreement.",
  "analysis.kappaEmpty":
    "Need at least two taggers on the same question to compute κ.",
  "analysis.pair": "Pair",
  "analysis.agreement": "Exact agreement",
  "analysis.nHint": "N = number of shared questions used in the calculation.",
  "analysis.corrTitle": "Bloom ↔ error rate",
  "analysis.corrHint":
    "Correlation between mean Bloom level (1=Remember … 6=Create) and item error rate.",
  "analysis.pearson": "Pearson r",
  "analysis.spearman": "Spearman ρ",

  "bloom.REMEMBER": "Remember",
  "bloom.UNDERSTAND": "Understand",
  "bloom.APPLY": "Apply",
  "bloom.ANALYZE": "Analyze",
  "bloom.EVALUATE": "Evaluate",
  "bloom.CREATE": "Create",
  "bloom.REMEMBER.desc":
    "Retrieving, recognizing, and recalling relevant knowledge from long-term memory.",
  "bloom.UNDERSTAND.desc":
    "Constructing meaning: interpreting, exemplifying, classifying, summarizing, inferring, comparing, explaining.",
  "bloom.APPLY.desc":
    "Carrying out or using a procedure in a familiar or new situation (executing / implementing).",
  "bloom.ANALYZE.desc":
    "Breaking into parts and relating them (differentiating, organizing, attributing).",
  "bloom.EVALUATE.desc":
    "Making judgments based on criteria and standards (checking, critiquing).",
  "bloom.CREATE.desc":
    "Reorganizing elements into a new whole or producing something original (generating, planning, producing).",

  "admin.progressTitle": "Tagging progress",
  "admin.progressSubtitle": "Track how far each tagger is.",
  "admin.questions": "Questions",
  "admin.assignments": "Assignments",
  "admin.taggers": "Taggers",
  "admin.tagger": "Tagger",
  "admin.done": "Done",
  "admin.pending": "Pending",
  "admin.total": "Total",
  "admin.pct": "%",
  "admin.lastUpdate": "Last update",
  "admin.noTaggers": "No taggers yet. Create users, then assign questions.",

  "admin.importTitle": "Upload questions from CSV",
  "admin.importSubtitle":
    "Upload questions_for_human_review.csv (with course/quiz columns). Existing questions are upserted by question_id.",
  "admin.csvFile": "CSV file",
  "admin.selected": "Selected: {name}",
  "admin.importing": "Importing…",
  "admin.importSuccess":
    "Upserted {questions} questions, {courses} new courses, {quizzes} new quizzes.",
  "admin.importErrors": "{count} error(s)",

  "admin.usersTitle": "Manage users",
  "admin.usersSubtitle":
    "Create users, assign one or more roles, and reset passwords.",
  "admin.name": "Name",
  "admin.email": "Email",
  "admin.password": "Password",
  "admin.role": "Role",
  "admin.roles": "Available roles",
  "admin.rolesHint":
    "Admins also get the tagger role so they can tag and switch views.",
  "admin.createUser": "Create user",
  "admin.userCreated": "User created.",
  "admin.userUpdated": "User updated.",
  "admin.edit": "Edit",
  "admin.cancel": "Cancel",
  "admin.roleTagger": "tagger",
  "admin.roleAdmin": "admin",

  "admin.assignTitle": "Assign questions to taggers",
  "admin.assignSubtitle":
    "Select one or more taggers and assign chosen questions, multiple courses, or multiple quizzes.",
  "admin.assignBy": "Assign by",
  "admin.assignQuestions": "Selected questions",
  "admin.assignCourse": "Courses",
  "admin.assignQuiz": "Quizzes / exams",
  "admin.course": "Course",
  "admin.quiz": "Quiz",
  "admin.taggersSelect": "Taggers",
  "admin.coursesSelect": "Courses",
  "admin.quizzesSelect": "Quizzes",
  "admin.selectAll": "Select all",
  "admin.clearSelection": "Clear",
  "admin.assignPreview":
    "{questions} question(s) × {taggers} tagger(s) = assignments to create",
  "admin.noCourses": "No courses available.",
  "admin.noQuizzes": "No quizzes available.",
  "admin.assign": "Assign",
  "admin.assignSelf": "Add me",
  "admin.assigning": "Assigning…",
  "admin.assignResult":
    "Created {created} assignments ({questions} questions × {taggers} taggers). Skipped {skipped} (already present).",
  "admin.selectTagger": "Select at least one tagger.",
  "admin.noQuestions": "No questions to assign.",
  "admin.filterQuestions": "Filter questions",
  "admin.searchPlaceholder": "Search question text…",
  "admin.selectedCount": "Selected {selected} / showing {showing}",

  "admin.togglesTitle": "Question flags",
  "admin.togglesSubtitle":
    "Choose which flags taggers see (e.g. Libro aggiuntivo). Only active ones appear while tagging.",
  "admin.togglesAdd": "New flag",
  "admin.togglesLabelPlaceholder": "e.g. Libro aggiuntivo",
  "admin.togglesCreate": "Create",
  "admin.togglesCreated": "Flag created.",
  "admin.togglesDeleted": "Flag deleted.",
  "admin.togglesDeleteConfirm": "Delete flag “{label}”?",
  "admin.togglesActive": "Active",
  "admin.togglesActiveAria": "Enable {label}",
  "admin.togglesLabel": "Label",
  "admin.togglesKey": "Key",
  "admin.togglesDelete": "Delete",
  "admin.togglesEmpty": "No flags defined.",

  "pagination.prev": "Previous",
  "pagination.next": "Next",
  "pagination.page": "Page {page} / {pages}",
  "pagination.range": "{from}–{to} of {total}",

  "error.generic": "An unexpected error occurred.",
  "error.notFound": "The requested page could not be found.",
  "error.title": "Error",
};

const dictionaries: Record<Locale, Dict> = { it, en };

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

function readInitialLocale(): Locale {
  if (typeof window === "undefined") return "it";
  const saved = window.localStorage.getItem(STORAGE_KEY);
  return saved === "en" || saved === "it" ? saved : "it";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readInitialLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
    window.localStorage.setItem(STORAGE_KEY, locale);
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      const dict = dictionaries[locale];
      let value = dict[key] ?? dictionaries.en[key] ?? key;
      if (vars) {
        for (const [name, raw] of Object.entries(vars)) {
          value = value.replaceAll(`{${name}}`, String(raw));
        }
      }
      return value;
    },
    [locale],
  );

  const value = useMemo(
    () => ({ locale, setLocale, t }),
    [locale, setLocale, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}

export function LanguageSwitch({ className = "" }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();
  return (
    <div className={`lang-switch ${className}`} aria-label={t("lang.label")}>
      <button
        type="button"
        className={`btn btn-xs join-item ${locale === "it" ? "btn-primary" : "btn-ghost"}`}
        onClick={() => setLocale("it")}
      >
        {t("lang.it")}
      </button>
      <button
        type="button"
        className={`btn btn-xs join-item ${locale === "en" ? "btn-primary" : "btn-ghost"}`}
        onClick={() => setLocale("en")}
      >
        {t("lang.en")}
      </button>
    </div>
  );
}
