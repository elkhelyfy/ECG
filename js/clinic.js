/* Atelier 7 : cas cliniques. Un patient (contexte, constantes), son ECG, une question, puis la correction
   (lecture systématique, diagnostic, conduite). Chaque vignette s'appuie sur un tracé de l'atlas (caseId). */
(function (root) {
  'use strict';
  const E = root.ECG, LIB = root.ECGCASES;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const STORE = 'ecg.cc';
  const store = {
    get() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; } },
    set(v) { try { localStorage.setItem(STORE, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } }
  };

  const GROUPS = [
    { id: 'douleur', label: 'Douleur thoracique' },
    { id: 'palpit', label: 'Palpitations' },
    { id: 'malaise', label: 'Malaise, syncope, bradycardie' },
    { id: 'terrain', label: 'Terrain et contexte particuliers' }
  ];

  /* titre : ne doit pas trahir le diagnostic. autres : 3 diagnostics proposés en plus du bon. */
  const CC = [
    {
      id: 'cc-inf', group: 'douleur', caseId: 'stemiinf', autres: ['peri', 'necinf', 'scamoins'],
      titre: 'Douleur épigastrique chez un diabétique',
      patient: 'Homme, 62 ans', terrain: 'Diabète de type 2, tabagisme actif (40 paquets-années), hypertension.',
      histoire: 'Douleur épigastrique et rétrosternale constrictive depuis 50 minutes, apparue au repos, avec nausées et sueurs. Il pense à une « indigestion ».',
      constantes: [['FC', '58/min'], ['PA', '100/65 mmHg'], ['SpO₂', '96 %'], ['T', '36,8 °C']],
      examen: 'Pâleur, sueurs. Pas de souffle. Turgescence jugulaire modérée, poumons libres.',
      lecture: ['Rythme sinusal à 58/min, PR et QRS normaux', 'Sus-décalage ST convexe en DII, DIII et aVF, plus marqué en DIII qu’en DII', 'Miroir : sous-décalage en DI et aVL', 'Bradycardie sinusale : réflexe vagal fréquent dans le territoire inférieur'],
      diagnostic: 'Infarctus du myocarde avec sus-décalage ST inférieur (STEMI), probable occlusion de la coronaire droite. La turgescence jugulaire avec poumons libres et hypotension fait suspecter une extension au ventricule droit.',
      conduite: ['Appel du SAMU / alerte salle de cathétérisme : angioplastie primaire, délai ECG–ponction < 120 min (sinon fibrinolyse)', 'Aspirine 150–300 mg, anticoagulant (héparine) ; inhibiteur P2Y12 selon protocole', 'Enregistrer V3R, V4R (extension VD) et V7–V9 (extension postérieure)', 'Pas de dérivés nitrés ni de diurétique si atteinte du VD : remplissage prudent'],
      retenir: 'Douleur « digestive » chez un diabétique : ECG dans les 10 minutes. DIII > DII = coronaire droite → chercher le VD.'
    },
    {
      id: 'cc-ant', group: 'douleur', caseId: 'stemiant', autres: ['peri', 'brugada', 'wellens'],
      titre: 'Douleur thoracique brutale au travail',
      patient: 'Homme, 54 ans', terrain: 'Dyslipidémie non traitée, père décédé d’un infarctus à 55 ans.',
      histoire: 'Douleur rétrosternale constrictive irradiant au bras gauche et à la mâchoire depuis 30 minutes, survenue en portant des cartons, non soulagée par le repos.',
      constantes: [['FC', '92/min'], ['PA', '145/90 mmHg'], ['SpO₂', '97 %']],
      examen: 'Anxieux, en sueurs. Auscultation normale.',
      lecture: ['Rythme sinusal à 92/min', 'Sus-décalage ST convexe en V1 à V5', 'Miroir : sous-décalage ST dans le territoire inférieur', 'Pas de bloc de branche'],
      diagnostic: 'STEMI antérieur étendu : occlusion de l’artère interventriculaire antérieure (IVA) proximale.',
      conduite: ['Angioplastie primaire en urgence', 'Aspirine, anticoagulant, inhibiteur P2Y12, antalgique (morphine si besoin)', 'Scope continu : risque de FV dans les premières heures, défibrillateur à proximité'],
      retenir: 'Sus-décalage convexe systématisé + miroir = STEMI. Le miroir élimine la péricardite.'
    },
    {
      id: 'cc-peri', group: 'douleur', caseId: 'peri', autres: ['stemiant', 'brugada', 'hyperk'],
      titre: 'Douleur thoracique après un syndrome grippal',
      patient: 'Homme, 24 ans', terrain: 'Aucun antécédent. Syndrome grippal il y a 10 jours.',
      histoire: 'Douleur thoracique depuis 2 jours, majorée par l’inspiration profonde et le décubitus, soulagée en se penchant en avant.',
      constantes: [['FC', '100/min'], ['PA', '125/75 mmHg'], ['T', '38,2 °C']],
      examen: 'Frottement péricardique à l’auscultation. Pas de signe d’insuffisance cardiaque.',
      lecture: ['Rythme sinusal à 100/min', 'Sus-décalage ST diffus, concave vers le haut, non systématisé', 'Pas de miroir (sauf en aVR et V1)', 'Sous-décalage du segment PR, sus-décalage du PR en aVR'],
      diagnostic: 'Péricardite aiguë, probablement virale.',
      conduite: ['Échographie cardiaque (épanchement, tamponnade), troponine (myopéricardite ?)', 'Aspirine ou AINS à forte dose + colchicine 3 mois, repos sportif', 'Hospitalisation si fièvre > 38 °C, épanchement abondant, troponine élevée ou échec du traitement'],
      retenir: 'ST diffus concave sans miroir + PR sous-décalé = péricardite. La douleur change avec la position.'
    },
    {
      id: 'cc-wellens', group: 'douleur', caseId: 'wellens', autres: ['necinf', 'ep', 'hvg'],
      titre: 'Douleur la veille, plus rien ce matin',
      patient: 'Homme, 52 ans', terrain: 'Tabagisme, surpoids.',
      histoire: 'Hier soir, douleur thoracique constrictive de 20 minutes, spontanément résolutive. Consulte ce matin sur insistance de son épouse. Ne ressent plus rien.',
      constantes: [['FC', '68/min'], ['PA', '135/80 mmHg']],
      examen: 'Normal.',
      lecture: ['Rythme sinusal à 68/min', 'Ondes T négatives, profondes et symétriques en V2–V3', 'Pas de sus-décalage ST, pas d’onde Q de nécrose', 'Progression de R conservée'],
      diagnostic: 'Syndrome de Wellens : sténose critique de l’IVA proximale, à haut risque d’infarctus antérieur étendu.',
      conduite: ['Hospitalisation en USIC, troponine (souvent peu élevée)', 'Coronarographie rapide (< 24 h)', 'Épreuve d’effort contre-indiquée : elle peut déclencher l’infarctus'],
      retenir: 'Douleur résolue + T négatives profondes en V2–V3 = Wellens. Coronarographie, jamais d’épreuve d’effort.'
    },
    {
      id: 'cc-ep', group: 'douleur', caseId: 'ep', autres: ['tachy', 'peri', 'stemiinf'],
      titre: 'Dyspnée après un accouchement',
      patient: 'Femme, 34 ans', terrain: 'Accouchement par césarienne il y a 12 jours. Contraception œstroprogestative avant la grossesse.',
      histoire: 'Dyspnée brutale ce matin avec douleur basithoracique droite et une lipothymie.',
      constantes: [['FC', '114/min'], ['PA', '110/70 mmHg'], ['SpO₂', '89 % en air ambiant'], ['FR', '26/min']],
      examen: 'Mollet gauche douloureux et augmenté de volume. Auscultation pulmonaire normale.',
      lecture: ['Tachycardie sinusale à 114/min', 'Aspect S1Q3T3 : onde S en DI, onde Q et T négative en DIII', 'Ondes T négatives de V1 à V3 (surcharge du ventricule droit)', 'Retard droit'],
      diagnostic: 'Embolie pulmonaire avec signes électriques de cœur pulmonaire aigu, sur thrombose veineuse profonde du post-partum.',
      conduite: ['Probabilité clinique forte : anticoagulation sans attendre', 'Angioscanner thoracique ; échographie cardiaque (dilatation du VD), troponine, BNP', 'Thrombolyse si état de choc'],
      retenir: 'L’ECG de l’embolie pulmonaire est le plus souvent une tachycardie sinusale. S1Q3T3 : peu sensible, évocateur dans ce contexte.'
    },
    {
      id: 'cc-fa', group: 'palpit', caseId: 'fa', autres: ['flutvar', 'tam', 'arythmie'],
      titre: 'Palpitations et essoufflement chez une femme âgée',
      patient: 'Femme, 78 ans', terrain: 'Hypertension artérielle traitée, diabète de type 2.',
      histoire: 'Palpitations irrégulières depuis 2 jours, essoufflement à la montée des escaliers. Aucun épisode similaire connu.',
      constantes: [['FC', '≈ 90/min, irrégulière'], ['PA', '150/85 mmHg'], ['SpO₂', '95 %']],
      examen: 'Pouls irrégulier. Pas de souffle. Pas d’œdème.',
      lecture: ['Rythme irrégulièrement irrégulier', 'Aucune onde P ; trémulation de la ligne de base, ondes f en V1', 'QRS fins, fréquence moyenne autour de 90/min', 'Pas de trouble de repolarisation'],
      diagnostic: 'Fibrillation atriale de découverte récente (< 48 h), bien tolérée.',
      conduite: ['Score CHA₂DS₂-VA : âge ≥ 75 ans (2) + HTA (1) + diabète (1) = 4 → anticoagulation (AOD) indiquée', 'Contrôle de la fréquence (bêtabloquant) ; cardioversion discutée selon les symptômes', 'Bilan : TSH, kaliémie, fonction rénale, échographie cardiaque'],
      retenir: 'Irrégulier sans P = FA. Premier réflexe : calculer le CHA₂DS₂-VA.'
    },
    {
      id: 'cc-trin', group: 'palpit', caseId: 'trin', autres: ['flut21', 'tachy', 'tv'],
      titre: 'Cœur qui s’emballe d’un coup',
      patient: 'Femme, 28 ans', terrain: 'Aucun traitement. Épisodes similaires brefs depuis l’adolescence.',
      histoire: 'Palpitations régulières très rapides, début brutal en se relevant, depuis 40 minutes. Sensation de battements dans le cou. Envie d’uriner.',
      constantes: [['FC', '180/min, régulière'], ['PA', '115/70 mmHg'], ['SpO₂', '99 %']],
      examen: 'Signe de la grenouille (battements jugulaires). Pas de signe de mauvaise tolérance.',
      lecture: ['Tachycardie régulière à QRS fins à 180/min', 'Pas d’onde P devant les QRS', 'Pseudo r′ en V1 et pseudo S en DII : P rétrograde collée au QRS', 'RR fixes'],
      diagnostic: 'Tachycardie par réentrée intra-nodale (maladie de Bouveret).',
      conduite: ['Manœuvre de Valsalva modifiée (expiration forcée puis jambes surélevées)', 'Échec : adénosine 6 mg IV rapide puis 12 mg, sous scope', 'Mauvaise tolérance : choc électrique synchronisé', 'Récidives : ablation de la voie lente'],
      retenir: 'Régulière, fine, 180/min, début et fin brutaux, jeune femme : TRIN. Vagal puis adénosine.'
    },
    {
      id: 'cc-flut', group: 'palpit', caseId: 'flut21', autres: ['tachy', 'trin', 'farapide'],
      titre: 'Fréquence fixe à 150/min depuis le matin',
      patient: 'Homme, 68 ans', terrain: 'BPCO, ancien fumeur, insuffisance respiratoire non appareillée.',
      histoire: 'Palpitations et dyspnée depuis ce matin. Le scope des urgences affiche 150/min depuis 3 heures, sans aucune variation.',
      constantes: [['FC', '150/min, régulière'], ['PA', '130/80 mmHg'], ['SpO₂', '92 %']],
      examen: 'Distension thoracique, quelques sibilants.',
      lecture: ['Tachycardie régulière à QRS fins exactement à 150/min', 'Activité atriale régulière entre les QRS ; une 2ᵉ onde se cache dans la T', 'Fréquence atriale 300/min, conduction 2:1', 'La fréquence ne varie pas dans le temps'],
      diagnostic: 'Flutter atrial typique conduit en 2:1.',
      conduite: ['Manœuvre vagale ou adénosine : démasque les dents de scie (conduction 4:1 transitoire)', 'Anticoagulation selon le CHA₂DS₂-VA comme la FA', 'Réduction : cardioversion électrique ou stimulation atriale ; ablation de l’isthme cavo-tricuspide (traitement de référence)'],
      retenir: '150/min régulier et immuable = flutter 2:1 jusqu’à preuve du contraire.'
    },
    {
      id: 'cc-wpw', group: 'palpit', caseId: 'fapx', autres: ['fabb', 'tv', 'farapide'],
      titre: 'Palpitations chez un jeune sportif',
      patient: 'Homme, 22 ans', terrain: 'Footballeur amateur. On lui aurait parlé d’un « ECG anormal » lors d’une visite médicale.',
      histoire: 'Palpitations très rapides et irrégulières après un match, avec sensation de malaise.',
      constantes: [['FC', '200 à 250/min, irrégulière'], ['PA', '95/60 mmHg'], ['SpO₂', '97 %']],
      examen: 'Pâle, conscient, marbrures discrètes des genoux.',
      lecture: ['Tachycardie irrégulière très rapide, certains RR < 250 ms', 'QRS larges dont la forme change d’un battement à l’autre (degré variable de pré-excitation)', 'Quelques QRS fins intercalés', 'Pas d’onde P organisée'],
      diagnostic: 'FA pré-excitée sur syndrome de Wolff-Parkinson-White : la voie accessoire conduit la FA aux ventricules sans filtre, risque de FV.',
      conduite: ['Instable : choc électrique synchronisé immédiat', 'Stable : flécaïnide ou ibutilide IV', 'Contre-indiqués : adénosine, vérapamil, diltiazem, digoxine, bêtabloquants IV (accélèrent la conduction par la voie accessoire)', 'Ablation de la voie accessoire'],
      retenir: 'Irrégulier + QRS larges et changeants + très rapide = FA pré-excitée. Jamais de freinateur nodal.'
    },
    {
      id: 'cc-tv', group: 'palpit', caseId: 'tv', autres: ['fabb', 'trin', 'flut11'],
      titre: 'Palpitations chez un ancien infarctus',
      patient: 'Homme, 67 ans', terrain: 'Infarctus antérieur il y a 8 ans, FEVG 35 %.',
      histoire: 'Palpitations régulières rapides depuis 1 heure, légère gêne thoracique. Il est conscient et parle normalement.',
      constantes: [['FC', '175/min, régulière'], ['PA', '105/70 mmHg'], ['SpO₂', '95 %']],
      examen: 'Ondes « a » en canon intermittentes au pouls jugulaire. Pas de signe d’insuffisance cardiaque.',
      lecture: ['Tachycardie régulière à QRS larges (> 140 ms) à 175/min', 'Dissociation AV : ondes P plus lentes, sans rapport avec les QRS', 'Axe hypergauche', 'Morphologie qui ne correspond à aucun bloc de branche typique'],
      diagnostic: 'Tachycardie ventriculaire monomorphe sur cicatrice d’infarctus, hémodynamiquement tolérée.',
      conduite: ['Scope, défibrillateur prêt ; choc électrique synchronisé au moindre signe de mauvaise tolérance', 'Tolérée : amiodarone IV, correction K⁺ et Mg²⁺', 'Jamais de vérapamil', 'Ensuite : bilan d’ischémie, défibrillateur implantable'],
      retenir: 'QRS larges réguliers sur cardiopathie = TV, même si le patient « va bien ».'
    },
    {
      id: 'cc-digi', group: 'terrain', caseId: 'esvbig', autres: ['esabig', 'esvtrig', 'bav2m2'],
      titre: 'Nausées et vision jaune sous traitement',
      patient: 'Femme, 84 ans', terrain: 'FA ancienne revenue en sinusal, insuffisance cardiaque, insuffisance rénale chronique. Traitement : digoxine, furosémide.',
      histoire: 'Nausées, vomissements et anorexie depuis 4 jours. Elle voit « tout en jaune ». Gastro-entérite il y a une semaine.',
      constantes: [['Pouls radial', '38/min'], ['FC au scope', '76/min'], ['PA', '110/60 mmHg']],
      examen: 'Déshydratation. Déficit pulsatile : le pouls compte la moitié des QRS du scope.',
      lecture: ['Rythme sinusal avec une ESV après chaque battement sinusal', 'ESV monomorphes, couplage fixe : bigéminisme ventriculaire', 'Repos compensateur', 'Les ESV précoces éjectent peu : déficit pulsatile (pouls à la moitié de la FC)'],
      diagnostic: 'Bigéminisme ventriculaire par intoxication digitalique, favorisée par l’insuffisance rénale aggravée par la déshydratation et l’hypokaliémie (vomissements, diurétique).',
      conduite: ['Arrêt de la digoxine, digoxinémie, kaliémie, créatininémie', 'Corriger l’hypokaliémie et la déshydratation, scope', 'Anticorps antidigoxine (Digifab) si trouble du rythme grave, hyperkaliémie ou bas débit'],
      retenir: 'Digoxine + troubles digestifs + vision jaune + bigéminisme = intoxication digitalique.'
    },
    {
      id: 'cc-hyperk', group: 'terrain', caseId: 'hyperk', autres: ['stemiant', 'hypok', 'peri'],
      titre: 'Faiblesse chez un dialysé',
      patient: 'Homme, 70 ans', terrain: 'Insuffisance rénale terminale en hémodialyse 3 fois par semaine.',
      histoire: 'A manqué sa séance de dialyse d’avant-hier. Faiblesse musculaire des jambes et paresthésies depuis ce matin.',
      constantes: [['FC', '70/min'], ['PA', '160/95 mmHg'], ['SpO₂', '96 %']],
      examen: 'Diminution de la force musculaire aux membres inférieurs.',
      lecture: ['Rythme sinusal à 70/min, PR allongé (200 ms), P aplaties', 'Ondes T amples, pointues, symétriques, à base étroite', 'QRS qui commencent à s’élargir', 'Pas de sus-décalage systématisé'],
      diagnostic: 'Hyperkaliémie sévère (menace vitale : risque de bradycardie extrême, de TV et d’asystolie).',
      conduite: ['Gluconate de calcium 10 % IV (stabilise la membrane, à répéter si l’ECG ne se normalise pas)', 'Insuline rapide + glucosé, salbutamol en nébulisation', 'Dialyse en urgence ; scope continu', 'Kaliémie de contrôle, arrêt des apports et des médicaments hyperkaliémiants'],
      retenir: 'T pointues + QRS qui s’élargissent = calcium IV avant même la kaliémie.'
    },
    {
      id: 'cc-tdp', group: 'malaise', caseId: 'tdp', autres: ['fv', 'tv', 'esvrt'],
      titre: 'Syncopes répétées à l’hôpital',
      patient: 'Femme, 55 ans', terrain: 'Hospitalisée pour pneumopathie traitée par érythromycine IV. Diurétique thiazidique pour une HTA. Kaliémie à 2,9 mmol/L.',
      histoire: 'Plusieurs pertes de connaissance brèves de quelques secondes, à reprise spontanée, depuis ce matin.',
      constantes: [['FC de base', '≈ 55/min'], ['PA', '120/70 mmHg']],
      examen: 'Normal entre les épisodes.',
      lecture: ['Battements de base avec QT très long', 'Une ESV précoce après une pause déclenche une tachycardie ventriculaire polymorphe', 'Les pointes tournent autour de la ligne de base (aspect en fuseau)', 'Accès autolimité'],
      diagnostic: 'Torsades de pointes sur QT long acquis : macrolide + hypokaliémie (diurétique) + bradycardie.',
      conduite: ['Sulfate de magnésium 2 g IV, même si la magnésémie est normale', 'Recharge potassique (K⁺ > 4,5 mmol/L), arrêt de l’érythromycine et du thiazidique', 'Accélérer la fréquence : isoprénaline ou entraînement électrosystolique', 'Choc électrique si dégénérescence en FV ; pas d’amiodarone'],
      retenir: 'Syncope + QT long + médicament + hypokaliémie = torsades. Magnésium.'
    },
    {
      id: 'cc-bav3', group: 'malaise', caseId: 'bav3', autres: ['brady', 'bav2m2', 'fareg'],
      titre: 'Chute sans prodrome chez un homme âgé',
      patient: 'Homme, 81 ans', terrain: 'Hypertension, aucun traitement bradycardisant.',
      histoire: 'Perte de connaissance brutale sans prodrome en marchant, avec traumatisme facial. Reprise de conscience rapide, sans confusion.',
      constantes: [['FC', '38/min, régulière'], ['PA', '170/60 mmHg']],
      examen: 'Plaie de l’arcade. Pouls lent et ample. Bruit de canon intermittent à l’auscultation.',
      lecture: ['Ondes P régulières à 85/min', 'QRS larges réguliers à 38/min', 'Aucune relation entre P et QRS : PR variable, dissociation complète', 'Échappement ventriculaire (QRS larges)'],
      diagnostic: 'Bloc auriculo-ventriculaire complet avec échappement ventriculaire lent : syncope d’Adams-Stokes.',
      conduite: ['Scope, voie veineuse, palettes de stimulation transcutanée', 'Isoprénaline IV en attendant ; atropine souvent inefficace sur un bloc infra-hissien', 'Kaliémie, troponine, recherche d’une cause réversible (médicament, infarctus inférieur, maladie de Lyme)', 'Stimulateur cardiaque définitif'],
      retenir: 'Syncope « à l’emporte-pièce » + P et QRS dissociés = BAV complet. Stimulation.'
    },
    {
      id: 'cc-fareg', group: 'malaise', caseId: 'fareg', autres: ['falente', 'bav3', 'fa'],
      titre: 'Pouls lent et régulier chez une patiente en FA',
      patient: 'Femme, 80 ans', terrain: 'FA permanente connue, traitée par digoxine et bisoprolol. Insuffisance rénale.',
      histoire: 'Asthénie et lipothymies depuis une semaine. Son médecin note un pouls « enfin régulier ».',
      constantes: [['FC', '44/min, régulière'], ['PA', '105/60 mmHg']],
      examen: 'Pouls lent et parfaitement régulier.',
      lecture: ['Ondes f de fibrillation sur la ligne de base', 'RR strictement réguliers à 44/min', 'QRS fins : échappement jonctionnel', 'Une FA ne se régularise jamais spontanément'],
      diagnostic: 'FA régularisée par un BAV complet avec échappement jonctionnel, sur surdosage en freinateurs (digoxine + bêtabloquant, insuffisance rénale).',
      conduite: ['Arrêt de la digoxine et du bêtabloquant ; digoxinémie, kaliémie, créatinine', 'Scope ; atropine ou isoprénaline si mauvaise tolérance, entraînement électrosystolique si besoin', 'Anticorps antidigoxine si intoxication grave'],
      retenir: 'FA devenue régulière et lente = BAV complet, souvent digitalique.'
    },
    {
      id: 'cc-brugada', group: 'malaise', caseId: 'brugada', autres: ['stemiant', 'bbd', 'peri'],
      titre: 'Malaise fébrile chez un homme jeune',
      patient: 'Homme, 35 ans', terrain: 'Frère décédé subitement pendant son sommeil à 32 ans.',
      histoire: 'Syndrome grippal avec fièvre à 39,5 °C. Perte de connaissance brève cette nuit, sans prodrome.',
      constantes: [['FC', '70/min'], ['PA', '125/75 mmHg'], ['T', '39,5 °C']],
      examen: 'Normal en dehors de la fièvre.',
      lecture: ['Rythme sinusal à 70/min', 'Sus-décalage ST en dôme (« coved ») ≥ 2 mm en V1–V2, suivi d’une T négative', 'Aspect de pseudo-bloc de branche droit', 'Pas de miroir, pas de sus-décalage dans les autres territoires'],
      diagnostic: 'Syndrome de Brugada de type 1, démasqué par la fièvre, avec syncope suspecte d’arythmie ventriculaire et antécédent familial de mort subite.',
      conduite: ['Traiter la fièvre énergiquement (paracétamol), scope continu', 'Éviter les médicaments contre-indiqués (liste brugadadrugs.org : classe I, certains psychotropes)', 'Avis rythmologique : défibrillateur implantable discuté (syncope arythmique)', 'Enquête familiale (ECG des apparentés, génétique SCN5A)'],
      retenir: 'Fièvre + syncope + ST en dôme en V1–V2 = Brugada. Antipyrétique et défibrillateur.'
    },
    {
      id: 'cc-froid', group: 'terrain', caseId: 'hypotherm', autres: ['stemiinf', 'brady', 'hyperk'],
      titre: 'Patient retrouvé dehors en hiver',
      patient: 'Homme, 58 ans', terrain: 'Sans domicile, alcoolisation chronique.',
      histoire: 'Retrouvé allongé sur un banc par une nuit de janvier, somnolent et confus.',
      constantes: [['FC', '44/min'], ['PA', '95/60 mmHg'], ['T', '29 °C']],
      examen: 'Frissons, rigidité. Glasgow 12.',
      lecture: ['Bradycardie sinusale à 44/min, PR allongé', 'Onde J d’Osborn : bosse positive à la fin du QRS, ample en DII et V3–V6', 'QT allongé', 'Artéfacts de trémulation musculaire (frissons)'],
      diagnostic: 'Hypothermie modérée (28–32 °C) avec ondes J d’Osborn.',
      conduite: ['Réchauffement externe actif, solutés réchauffés, mobilisation douce (risque de FV)', 'Glycémie, ionogramme, recherche d’un traumatisme ou d’une intoxication', 'Arrêt cardiaque : réanimation prolongée, réchauffement par circulation extracorporelle'],
      retenir: 'Onde J d’Osborn + bradycardie + frissons = hypothermie. « Nobody is dead until warm and dead. »'
    },
    {
      id: 'cc-electrodes', group: 'terrain', caseId: 'inversion', autres: ['necinf', 'hbag', 'rsn'],
      titre: 'ECG préopératoire d’un patient asymptomatique',
      patient: 'Homme, 45 ans', terrain: 'Aucun antécédent. Bilan avant une chirurgie de hernie inguinale.',
      histoire: 'Aucun symptôme. L’ECG a été réalisé rapidement en consultation d’anesthésie.',
      constantes: [['FC', '74/min'], ['PA', '128/78 mmHg']],
      examen: 'Normal.',
      lecture: ['Rythme régulier à 74/min, QRS fins', 'DI entièrement négatif : P, QRS et T', 'aVR positive ; DII et DIII échangées, aVL et aVR aussi', 'Précordiales normales avec progression de R conservée'],
      diagnostic: 'Inversion des électrodes des bras (rouge et jaune), ECG par ailleurs normal.',
      conduite: ['Vérifier la position des électrodes (rouge au bras droit, jaune au bras gauche) et refaire l’ECG', 'Aucun examen complémentaire'],
      retenir: 'DI tout négatif avec précordiales normales = électrodes inversées, pas une dextrocardie.'
    }
  ];

  const byId = id => CC.find(v => v.id === id);
  let paper, cur = null, done = store.get(), chat = null, answered = null, realShown = null;

  function hash(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function choices(v) {
    const r = E.rng(hash(v.id));
    return [v.caseId].concat(v.autres.filter(id => LIB.byId(id)).slice(0, 3))
      .map(id => [id, r()]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  }

  function list() {
    const html = GROUPS.map(g => {
      const items = CC.filter(v => v.group === g.id);
      return `<div class="a-group"><p class="a-cat">${g.label}</p>${items.map(v =>
        `<button class="a-item" data-id="${v.id}" aria-current="${cur && v.id === cur.id}"><span>${esc(v.titre)}</span>${done[v.id] ? `<i class="cc-done ${done[v.id] === 'ok' ? 'ok' : 'bad'}" title="${done[v.id] === 'ok' ? 'Résolu' : 'Erreur'}"></i>` : ''}</button>`).join('')}</div>`;
    }).join('');
    const box = $('ccList');
    box.innerHTML = html;
    box.querySelectorAll('.a-item').forEach(b => b.addEventListener('click', () => open(b.dataset.id, true)));
  }

  function open(id, scroll) {
    const v = byId(id) || CC[0], c = LIB.byId(v.caseId);
    cur = v; answered = null; realShown = null;
    if ($('ccRealNote')) $('ccRealNote').hidden = true;
    $('ccSelect').value = v.id;
    const n = CC.indexOf(v) + 1;
    $('ccHead').innerHTML = `<p class="eyebrow">Cas ${n} sur ${CC.length} · ${GROUPS.find(g => g.id === v.group).label}</p><h2>${esc(v.titre)}</h2>`;
    $('ccPatient').innerHTML = `
      <div class="cc-id"><b>${esc(v.patient)}</b><span>${esc(v.terrain)}</span></div>
      <p>${esc(v.histoire)}</p>
      <dl class="cc-vitals">${v.constantes.map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>
      <p class="cc-exam"><b>Examen :</b> ${esc(v.examen)}</p>`;
    paper.annot = false; $('ccAnnot').setAttribute('aria-pressed', 'false');
    paper.set(E.render(c.spec(17)), c.marks);
    $('ccChoices').innerHTML = choices(v).map(cid => `<button class="choice" data-id="${cid}">${esc(LIB.byId(cid).title)}</button>`).join('');
    $('ccChoices').querySelectorAll('.choice').forEach(b => b.addEventListener('click', () => answer(b.dataset.id)));
    const a = $('ccAnswer'); a.hidden = true; a.innerHTML = '';
    list();
    store.set(done); try { localStorage.setItem('ecg.ccCur', v.id); } catch (e) { /* stockage indisponible */ }
    if (chat) chat.refresh();
    if (scroll) $('ccHead').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function answer(id) {
    if (answered) return;
    answered = id;
    const v = cur, c = LIB.byId(v.caseId), ok = id === v.caseId;
    done[v.id] = ok ? 'ok' : 'bad'; store.set(done);
    $('ccChoices').querySelectorAll('.choice').forEach(b => {
      b.disabled = true;
      if (b.dataset.id === v.caseId) b.classList.add('right');
      else if (b.dataset.id === id) b.classList.add('wrong');
    });
    paper.annot = true; $('ccAnnot').setAttribute('aria-pressed', 'true'); paper.draw();
    const a = $('ccAnswer');
    a.hidden = false;
    a.innerHTML = `<p class="verdict ${ok ? 'ok' : 'bad'}">${ok ? 'Bon diagnostic' : 'Ce n’est pas ça. Réponse : ' + esc(c.title)}</p>
      <div class="cc-cols">
        <section><h4>Lecture du tracé</h4><ol>${v.lecture.map(x => `<li>${esc(x)}</li>`).join('')}</ol></section>
        <section><h4>Diagnostic</h4><p>${esc(v.diagnostic)}</p></section>
        <section><h4>Conduite à tenir</h4><ul>${v.conduite.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>
        <section class="cc-keep"><h4>À retenir</h4><p>${esc(v.retenir)}</p></section>
      </div>
      <p><a href="#atlas" data-case="${c.id}">Ouvrir la fiche « ${esc(c.title)} » dans l’atlas</a></p>
      ${root.Real && root.Real.forCase(c.id).length ? `<p><button class="btn ghost" id="ccReal" type="button">Voir ce diagnostic chez un vrai patient</button></p>` : ''}`;
    const rb = $('ccReal');
    if (rb) rb.addEventListener('click', async () => {
      const rec = root.Real.forCase(c.id)[0];
      rb.disabled = true; rb.textContent = 'Chargement du tracé…';
      try {
        const d = await root.Real.load(rec);
        if (cur !== v) return;
        realShown = d; paper.set(d, []);
        rb.textContent = 'Tracé de vrai patient affiché';
        $('ccRealNote').hidden = false;
        $('ccRealNote').innerHTML = `<b>Vrai patient</b> · ${root.Real.who(rec)} · PTB-XL n° ${rec.id} (PhysioNet, CC BY 4.0). Compte rendu d’origine : « ${esc(rec.report)} ». Ce n’est pas le patient de la vignette : même diagnostic, autre personne.`;
        $('ccPaper').closest('.scroll-x').scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch (e) { rb.textContent = 'Tracé réel indisponible hors connexion'; }
    });
    list();
    if (chat) chat.refresh();
  }

  function step(d) {
    const i = (CC.indexOf(cur) + d + CC.length) % CC.length;
    open(CC[i].id, true);
  }

  function init() {
    paper = new root.Paper($('ccPaper'), { layout: '12' });
    root.Atlas.toolbar('cc', paper);
    const note = document.createElement('span'); note.className = 'real-credit'; note.id = 'ccRealNote'; note.hidden = true;
    const hint = $('ccPaper').closest('.scroll-x').nextElementSibling;
    if (hint && hint.classList.contains('hint')) hint.prepend(note);
    const sel = $('ccSelect');
    GROUPS.forEach(g => {
      const og = document.createElement('optgroup'); og.label = g.label;
      CC.filter(v => v.group === g.id).forEach(v => og.append(new Option(v.titre, v.id)));
      sel.append(og);
    });
    sel.addEventListener('change', () => open(sel.value));
    $('ccPrev').addEventListener('click', () => step(-1));
    $('ccNext').addEventListener('click', () => step(1));
    $('ccCount').textContent = CC.length;
    // comme pour le quiz : l'assistant n'apparaît qu'après la réponse, pour ne pas souffler le diagnostic
    if (root.Chat) chat = root.Chat.attach($('ccPaper'), () => {
      if (!cur || !answered) return { off: 'Répondez d’abord.', hide: true };
      const given = LIB.byId(answered), c = LIB.byId(cur.caseId);
      return root.Chat.forCase(c, {
        key: 'cc' + cur.id + (realShown ? 'r' + realShown.real.id : ''),
        extra: `Vue : cas clinique, ECG 12 dérivations. Patient : ${cur.patient}. Terrain : ${cur.terrain} Histoire : ${cur.histoire} Constantes : ${cur.constantes.map(x => x.join(' ')).join(', ')}. Examen : ${cur.examen} L’étudiant a répondu « ${given ? given.title : '?'} » ; la bonne réponse est « ${c.title} ». Diagnostic complet attendu : ${cur.diagnostic}${realShown ? '\nLe tracé affiché est maintenant celui d’un VRAI patient (autre personne, même diagnostic) :\n' + root.Real.describe(realShown.real, realShown) : ''}`,
        chips: [['Conduite à tenir', 'Explique-moi la conduite à tenir pour ce patient, étape par étape, en t’appuyant sur son contexte.']]
          .concat(given && given.id !== c.id ? [[`Pourquoi pas ma réponse ?`, `J’ai répondu « ${given.title} ». Pourquoi ce n’est pas ça chez ce patient, et quel signe aurait dû m’orienter vers « ${c.title} » ?`]] : [])
      });
    }, { anchor: $('ccAnswer') });
    let last = null; try { last = localStorage.getItem('ecg.ccCur'); } catch (e) { /* stockage indisponible */ }
    open(last && byId(last) ? last : CC[0].id);
  }

  root.Clinic = { init, CASES: CC, redraw() { paper && paper.draw(); } };
})(window);
