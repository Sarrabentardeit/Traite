/**
 * Générateur de Traites - Script Production
 * Gestion complète du formulaire, validation, conversion et impression
 */

'use strict';

// ============================================
// CONFIGURATION ET CONSTANTES
// ============================================

const CONFIG = {
    storageKeys: {
        calibration: {
            top: 'traite-calib-top',
            left: 'traite-calib-left'
        },
        formData: 'traite-form-data'
    },
    defaultCurrency: 'DZD'
};

// ============================================
// UTILITAIRES - CONVERSION NOMBRE EN LETTRES
// ============================================

class NumberToWords {
    constructor() {
        this.unites = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
        this.dizaines = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];
        this.dizainesSpeciales = ['dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
        this.centaines = ['', 'cent', 'deux cent', 'trois cent', 'quatre cent', 'cinq cent', 'six cent', 'sept cent', 'huit cent', 'neuf cent'];
    }

    convert(nombre) {
        if (nombre === 0) return 'zéro';
        if (nombre < 0) return 'moins ' + this.convert(-nombre);

        let resultat = '';
        const partieEntiere = Math.floor(nombre);
        const partieDecimale = Math.round((nombre - partieEntiere) * 100);

        // Milliers
        if (partieEntiere >= 1000) {
            const millier = Math.floor(partieEntiere / 1000);
            if (millier === 1) {
                resultat += 'mille ';
            } else {
                resultat += this.convertMilliers(millier) + ' mille ';
            }
        }

        // Centaines, dizaines et unités
        const reste = partieEntiere % 1000;
        resultat += this.convertCentaines(reste);

        // Capitaliser
        resultat = resultat.trim();
        resultat = resultat.charAt(0).toUpperCase() + resultat.slice(1);

        // Ajouter "dinars"
        resultat += ' dinars';

        // Centimes
        if (partieDecimale > 0) {
            resultat += ' et ' + this.convertCentimes(partieDecimale) + ' centimes';
        }

        return resultat;
    }

    convertMilliers(nombre) {
        if (nombre < 100) {
            return this.convertCentaines(nombre);
        }
        const centaine = Math.floor(nombre / 100);
        const reste = nombre % 100;
        let result = '';
        if (centaine > 0) {
            result = this.centaines[centaine] + ' ';
        }
        result += this.convertCentaines(reste);
        return result.trim();
    }

    convertCentaines(nombre) {
        if (nombre === 0) return '';
        if (nombre < 100) return this.convertDizainesUnites(nombre);

        const centaine = Math.floor(nombre / 100);
        const reste = nombre % 100;
        let result = '';

        if (centaine > 0) {
            result = this.centaines[centaine];
            if (reste === 0 && centaine > 1) {
                result += 's';
            }
            result += ' ';
        }

        result += this.convertDizainesUnites(reste);
        return result;
    }

    convertDizainesUnites(nombre) {
        if (nombre === 0) return '';
        if (nombre < 10) return this.unites[nombre] + ' ';
        if (nombre < 20) return this.dizainesSpeciales[nombre - 10] + ' ';

        const dizaine = Math.floor(nombre / 10);
        const unite = nombre % 10;
        let result = '';

        if (dizaine === 7 || dizaine === 9) {
            result = this.dizaines[dizaine] + '-' + this.dizainesSpeciales[unite] + ' ';
        } else {
            result = this.dizaines[dizaine];
            if (unite > 0) {
                result += '-' + this.unites[unite];
            } else if (dizaine === 8) {
                result += 's';
            }
            result += ' ';
        }

        return result;
    }

    convertCentimes(nombre) {
        return this.convertDizainesUnites(nombre).trim();
    }
}

const numberToWords = new NumberToWords();

// ============================================
// UTILITAIRES - FORMATAGE
// ============================================

const Formatters = {
    date: (dateString) => {
        if (!dateString) return '';
        try {
            const date = new Date(dateString);
            const jour = String(date.getDate()).padStart(2, '0');
            const mois = String(date.getMonth() + 1).padStart(2, '0');
            const annee = date.getFullYear();
            return `${jour}/${mois}/${annee}`;
        } catch (e) {
            return '';
        }
    },

    montant: (montant) => {
        if (!montant && montant !== 0) return '';
        return parseFloat(montant).toFixed(2).replace('.', ',');
    }
};

// ============================================
// GESTIONNAIRE DE CALIBRATION
// ============================================

class CalibrationManager {
    static load() {
        const top = localStorage.getItem(CONFIG.storageKeys.calibration.top) || '0mm';
        const left = localStorage.getItem(CONFIG.storageKeys.calibration.left) || '0mm';

        document.documentElement.style.setProperty('--calib-top', top);
        document.documentElement.style.setProperty('--calib-left', left);

        return { top: parseFloat(top), left: parseFloat(left) };
    }

    static save(top, left) {
        const topValue = top + 'mm';
        const leftValue = left + 'mm';

        localStorage.setItem(CONFIG.storageKeys.calibration.top, topValue);
        localStorage.setItem(CONFIG.storageKeys.calibration.left, leftValue);

        document.documentElement.style.setProperty('--calib-top', topValue);
        document.documentElement.style.setProperty('--calib-left', leftValue);
    }

    static reset() {
        localStorage.removeItem(CONFIG.storageKeys.calibration.top);
        localStorage.removeItem(CONFIG.storageKeys.calibration.left);
        this.save(0, 0);
    }
}

// ============================================
// GESTIONNAIRE DE FORMULAIRE
// ============================================

class FormManager {
    constructor() {
        this.form = document.getElementById('traiteForm');
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setDefaultDates();
    }

    setupEventListeners() {
        // Calcul automatique du montant en lettres
        document.getElementById('montant').addEventListener('input', (e) => {
            this.updateMontantEnLettres(e.target.value);
        });

        // Validation en temps réel
        this.form.addEventListener('input', () => {
            this.validateForm();
        });

        // Boutons d'action
        document.getElementById('simulationBtn').addEventListener('click', () => this.showSimulation());
        document.getElementById('previewBtn').addEventListener('click', () => this.showPreview());
        document.getElementById('printBtn').addEventListener('click', () => this.print());
        document.getElementById('resetBtn').addEventListener('click', () => this.reset());
    }

    setDefaultDates() {
        const today = new Date().toISOString().split('T')[0];
        const dateCreation = document.getElementById('dateCreation');
        if (!dateCreation.value) {
            dateCreation.value = today;
        }
    }

    updateMontantEnLettres(montant) {
        const montantLettresField = document.getElementById('montantLettres');
        if (montant && !isNaN(montant) && parseFloat(montant) > 0) {
            try {
                montantLettresField.value = numberToWords.convert(parseFloat(montant));
            } catch (e) {
                montantLettresField.value = '';
            }
        } else {
            montantLettresField.value = '';
        }
    }

    validateForm() {
        const requiredFields = this.form.querySelectorAll('[required]');
        let isValid = true;

        requiredFields.forEach(field => {
            if (!field.value.trim()) {
                isValid = false;
                field.classList.add('error');
            } else {
                field.classList.remove('error');
            }
        });

        return isValid;
    }

    getFormData() {
        const formData = new FormData(this.form);
        const data = {};

        for (const [key, value] of formData.entries()) {
            data[key] = value;
        }

        // Ajouter les checkboxes
        data.protestable = document.getElementById('protestable').checked;
        data.acceptation = document.getElementById('acceptation').checked;
        data.avail       = document.getElementById('avail').checked;

        return data;
    }

    fillPrintArea(data) {
        const fields = {
            'ordre-paiement':     data.ordrePaiement || '',
            'date-echeance':      Formatters.date(data.dateEcheance),
            'montant':            Formatters.montant(data.montant),
            'monnaie':            data.monnaie || CONFIG.defaultCurrency,
            'montant-lettres':    data.montantLettres || '',
            'code-itab':          data.codeItab || '',
            'code-agence':        data.codeAgence || '',
            'numero-compte':      data.numeroCompte || '',
            'banque':             data.banque || '',
            'a-lordre-de':        data.aLordreDe || '',
            'payeur':             data.payeur || '',
            'tireur':             data.tireur || '',
            'tire':               data.tire || '',
            'nom-cedant':         data.nomCedant || '',
            'lieu-creation':      data.lieuCreation || '',
            'date-creation':      Formatters.date(data.dateCreation),
            'echeance-duplicate': Formatters.date(data.dateEcheance),
            'valeur-en':          data.valeurEn || '',
            'domiciliation':      data.domiciliation || '',
            'aval-field':         data.aval || ''
        };

        Object.entries(fields).forEach(([className, value]) => {
            const field = document.querySelector(`.field.${className}`);
            if (field) field.textContent = value;
        });

        // Cases à cocher
        ['protestable', 'acceptation', 'avail'].forEach(className => {
            const field = document.querySelector(`.field.${className}`);
            if (field) {
                if (data[className]) {
                    field.classList.add('checked');
                } else {
                    field.classList.remove('checked');
                }
            }
        });
    }

    // ── Simulation ────────────────────────────────────────
    showSimulation() {
        const testData = {
            ordrePaiement: '009911990105',
            dateEcheance:  new Date(Date.now() + 90*24*60*60*1000).toISOString().split('T')[0],
            montant:       '3000.00',
            monnaie:       'DZD',
            codeItab:      '009',
            codeAgence:    '911',
            numeroCompte:  '990105',
            banque:        'Banque Populaire d\'Algérie',
            aLordreDe:     'SOCIÉTÉ ABC SARL',
            payeur:        'ENTREPRISE XYZ',
            tireur:        'MOHAMED ALI',
            tire:          'AHMED BENALI',
            nomCedant:     'KARIM DZIRI',
            lieuCreation:  'Alger',
            dateCreation:  new Date().toISOString().split('T')[0],
            valeurEn:      'Marchandises',
            domiciliation: 'Agence Centre, Alger',
            aval:          '',
            protestable:   true,
            acceptation:   false,
            avail:         false
        };

        // Remplir le formulaire avec les données de test
        Object.entries(testData).forEach(([key, value]) => {
            const field = document.getElementById(key);
            if (field) {
                if (field.type === 'checkbox') field.checked = value;
                else field.value = value;
            }
        });

        this.updateMontantEnLettres(testData.montant);

        const data = this.getFormData();
        this.fillPrintArea(data);
        CalibrationManager.load();

        const simWindow = window.open('', '_blank', 'width=1000,height=1400');
        const styleContent = document.querySelector('style') ? document.querySelector('style').textContent : '';

        simWindow.document.write(this.generateSimulationHTML(styleContent, data));
        simWindow.document.close();
    }

    generateSimulationHTML(styleContent, data) {
        const calib = CalibrationManager.load();
        return `
<!DOCTYPE html>
<html>
<head>
    <title>Simulation d'Impression - Traite</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            margin: 0; padding: 20px; font-family: Arial, sans-serif;
            background: #2c3e50; display: flex; flex-direction: column; align-items: center;
        }
        .simulation-header {
            background: white; padding: 20px; border-radius: 8px;
            margin-bottom: 20px; width: 100%; max-width: 220mm;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }
        .simulation-header h2 { color: #007bff; margin-bottom: 10px; }
        .simulation-header p { color: #666; font-size: 14px; }
        .simulation-container {
            background: white; padding: 20px; border-radius: 8px;
            width: 100%; max-width: 220mm; box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }
        .traite-form-overlay {
            position: relative; width: 210mm; min-height: 297mm;
            border: 3px solid #333; margin: 0 auto;
            background:
                repeating-linear-gradient(0deg, transparent, transparent 9.9mm, rgba(0,123,255,0.1) 10mm),
                repeating-linear-gradient(90deg, transparent, transparent 9.9mm, rgba(0,123,255,0.1) 10mm),
                white;
        }
        .field {
            position: absolute; background: rgba(255,215,0,0.4); border: 2px solid #ff6b00;
            padding: 2px 4px; min-height: 5mm; z-index: 10; font-weight: 600;
            box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        }
        .field::before {
            content: attr(data-label); position: absolute; top: -22px; left: -2px;
            font-size: 8pt; color: #ff6b00; background: rgba(255,255,255,0.95);
            padding: 2px 6px; border: 1px solid #ff6b00; white-space: nowrap;
            font-weight: bold; border-radius: 3px; z-index: 20;
        }
        .field.checked::after { content: "X"; display: block; text-align: center; font-weight: bold; font-size: 14pt; color: #000; }
        .info-panel { margin-top: 20px; padding: 15px; background: #e7f3ff; border-left: 4px solid #007bff; border-radius: 4px; }
        .info-panel h3 { color: #007bff; margin-bottom: 10px; }
        .info-panel ul { margin-left: 20px; color: #555; }
        .info-panel li { margin-bottom: 5px; }
        .calibration-panel { margin-top: 15px; padding: 15px; background: #fff3cd; border-left: 4px solid #ffc107; border-radius: 4px; }
        .calibration-panel label { display: inline-block; margin: 5px 10px; }
        .calibration-panel input { width: 80px; padding: 5px; margin: 0 5px; border: 1px solid #ddd; border-radius: 4px; }
        .calibration-panel button { padding: 8px 15px; margin: 5px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600; }
        .calibration-panel button:hover { background: #0056b3; }
        :root { --calib-top: ${calib.top}mm; --calib-left: ${calib.left}mm; }
        /* Positions des champs */
        .field.ordre-paiement    { top: calc(18mm + var(--calib-top)); left: calc(120mm + var(--calib-left)); width: 80mm;  font-size:10pt; font-weight:600; }
        .field.date-echeance     { top: calc(45mm + var(--calib-top)); left: calc(150mm + var(--calib-left)); width: 50mm;  font-size:11pt; }
        .field.montant           { top: calc(70mm + var(--calib-top)); left: calc(140mm + var(--calib-left)); width: 60mm;  font-size:12pt; font-weight:bold; text-align:right; }
        .field.monnaie           { top: calc(70mm + var(--calib-top)); left: calc(198mm + var(--calib-left)); width: 12mm;  font-size:11pt; }
        .field.montant-lettres   { top: calc(77mm + var(--calib-top)); left: calc(10mm  + var(--calib-left)); width: 190mm; font-size:11pt; font-style:italic; white-space:normal; word-wrap:break-word; }
        .field.code-itab         { top: calc(88mm + var(--calib-top)); left: calc(118mm + var(--calib-left)); width: 20mm;  font-size:10pt; }
        .field.code-agence       { top: calc(88mm + var(--calib-top)); left: calc(140mm + var(--calib-left)); width: 20mm;  font-size:10pt; }
        .field.numero-compte     { top: calc(88mm + var(--calib-top)); left: calc(162mm + var(--calib-left)); width: 38mm;  font-size:10pt; }
        .field.banque            { top: calc(100mm+ var(--calib-top)); left: calc(10mm  + var(--calib-left)); width: 190mm; font-size:11pt; }
        .field.a-lordre-de       { top: calc(110mm+ var(--calib-top)); left: calc(10mm  + var(--calib-left)); width: 190mm; font-size:11pt; }
        .field.payeur            { top: calc(120mm+ var(--calib-top)); left: calc(10mm  + var(--calib-left)); width: 190mm; font-size:11pt; }
        .field.aval-field        { top: calc(125mm+ var(--calib-top)); left: calc(10mm  + var(--calib-left)); width: 190mm; font-size:11pt; }
        .field.tireur            { top: calc(130mm+ var(--calib-top)); left: calc(10mm  + var(--calib-left)); width: 190mm; font-size:11pt; }
        .field.tire              { top: calc(140mm+ var(--calib-top)); left: calc(10mm  + var(--calib-left)); width: 190mm; font-size:11pt; }
        .field.nom-cedant        { top: calc(150mm+ var(--calib-top)); left: calc(10mm  + var(--calib-left)); width: 190mm; font-size:11pt; }
        .field.lieu-creation     { top: calc(162mm+ var(--calib-top)); left: calc(10mm  + var(--calib-left)); width: 85mm;  font-size:10pt; }
        .field.date-creation     { top: calc(162mm+ var(--calib-top)); left: calc(100mm + var(--calib-left)); width: 50mm;  font-size:10pt; }
        .field.echeance-duplicate{ top: calc(162mm+ var(--calib-top)); left: calc(155mm + var(--calib-left)); width: 45mm;  font-size:10pt; }
        .field.valeur-en         { top: calc(172mm+ var(--calib-top)); left: calc(10mm  + var(--calib-left)); width: 85mm;  font-size:10pt; }
        .field.domiciliation     { top: calc(182mm+ var(--calib-top)); left: calc(10mm  + var(--calib-left)); width: 190mm; font-size:11pt; }
        .field.protestable       { top: calc(195mm+ var(--calib-top)); left: calc(10mm  + var(--calib-left)); width:5mm; height:5mm; line-height:5mm; text-align:center; font-size:13pt; font-weight:bold; }
        .field.acceptation       { top: calc(203mm+ var(--calib-top)); left: calc(10mm  + var(--calib-left)); width:5mm; height:5mm; line-height:5mm; text-align:center; font-size:13pt; font-weight:bold; }
        .field.avail             { top: calc(211mm+ var(--calib-top)); left: calc(10mm  + var(--calib-left)); width:5mm; height:5mm; line-height:5mm; text-align:center; font-size:13pt; font-weight:bold; }
        .field.protestable.checked::before,.field.acceptation.checked::before,.field.avail.checked::before { content:"X"; display:block; }
        @media print { body{background:white;padding:0} .simulation-header,.info-panel,.calibration-panel{display:none} .field{background:transparent;border:none} .field::before{display:none} @page{size:A4;margin:0} }
    </style>
</head>
<body>
    <div class="simulation-header">
        <h2>Simulation d'impression — Traite</h2>
        <p>Les zones colorées montrent exactement où les données seront imprimées. Survolez une zone pour voir ses coordonnées.</p>
    </div>
    <div class="simulation-container">
        <div id="printAreaPreview">${document.getElementById('printArea').innerHTML}</div>
        <div class="info-panel">
            <h3>Repères</h3>
            <ul>
                <li>Zones jaunes = position d'impression de chaque champ</li>
                <li>Grille bleue = repères tous les 10mm</li>
                <li>Survolez une zone pour voir ses coordonnées (top / left)</li>
                <li>Ajustez la calibration ci-dessous si nécessaire</li>
            </ul>
        </div>
        <div class="calibration-panel">
            <strong>Calibration :</strong><br><br>
            <label>Décalage vertical : <input type="number" id="calibTop" value="${calib.top}" step="0.5"> mm</label>
            <label>Décalage horizontal : <input type="number" id="calibLeft" value="${calib.left}" step="0.5"> mm</label><br><br>
            <button onclick="applyCalibration()">Appliquer</button>
            <button onclick="resetCalibration()">Réinitialiser</button>
            <button onclick="window.print()">Imprimer</button>
        </div>
    </div>
    <script>
        document.querySelectorAll('.field').forEach(field => {
            const cls = [...field.classList].find(c => c !== 'field');
            if (cls) field.setAttribute('data-label', cls.replace(/-/g,' ').replace(/\\b\\w/g,l=>l.toUpperCase()));
            field.addEventListener('mouseenter', function() {
                const cr = this.closest('.traite-form-overlay').getBoundingClientRect(), r = this.getBoundingClientRect();
                this.title = 'top: '+((r.top-cr.top)/cr.height*297).toFixed(1)+'mm  |  left: '+((r.left-cr.left)/cr.width*210).toFixed(1)+'mm';
            });
        });
        function applyCalibration() {
            const t = +document.getElementById('calibTop').value||0, l = +document.getElementById('calibLeft').value||0;
            localStorage.setItem('${CONFIG.storageKeys.calibration.top}', t+'mm');
            localStorage.setItem('${CONFIG.storageKeys.calibration.left}', l+'mm');
            document.documentElement.style.setProperty('--calib-top', t+'mm');
            document.documentElement.style.setProperty('--calib-left', l+'mm');
            alert('Calibration sauvegardée.');
            window.location.reload();
        }
        function resetCalibration() {
            if (!confirm('Réinitialiser la calibration ?')) return;
            localStorage.removeItem('${CONFIG.storageKeys.calibration.top}');
            localStorage.removeItem('${CONFIG.storageKeys.calibration.left}');
            document.getElementById('calibTop').value = 0;
            document.getElementById('calibLeft').value = 0;
            document.documentElement.style.setProperty('--calib-top','0mm');
            document.documentElement.style.setProperty('--calib-left','0mm');
            alert('Calibration réinitialisée.');
            window.location.reload();
        }
    <\/script>
</body>
</html>`;
    }

    // ── Aperçu ────────────────────────────────────────────
    showPreview() {
        if (!this.validateForm()) {
            this.showError('Veuillez remplir tous les champs obligatoires');
            return;
        }

        const data = this.getFormData();
        this.fillPrintArea(data);
        CalibrationManager.load();

        const previewWindow = window.open('', '_blank', 'width=900,height=1200');
        const styleContent  = document.querySelector('style') ? document.querySelector('style').textContent : '';

        previewWindow.document.write(this.generatePreviewHTML(styleContent));
        previewWindow.document.close();
    }

    generatePreviewHTML(styleContent) {
        const calib = CalibrationManager.load();
        return `
<!DOCTYPE html>
<html>
<head>
    <title>Aperçu Traite</title>
    <style>
        body { margin:0; padding:20px; font-family:Arial,sans-serif; background:#f0f0f0; }
        .preview-container { background:white; padding:20px; margin:0 auto; max-width:220mm; }
        .traite-form-overlay {
            position:relative; width:210mm; min-height:297mm;
            border:2px solid #333; margin:0 auto; background:white;
            background-image:
                repeating-linear-gradient(0deg,transparent,transparent 9.9mm,rgba(200,200,200,0.3) 10mm),
                repeating-linear-gradient(90deg,transparent,transparent 9.9mm,rgba(200,200,200,0.3) 10mm);
        }
        .field { position:absolute; background:rgba(255,255,0,0.3); padding:2px 4px; border:1px solid #ff6b00; min-height:4mm; z-index:10; }
        .field::after { content:attr(data-label); position:absolute; top:-20px; left:0; font-size:8pt; color:#ff6b00; background:rgba(255,255,255,0.95); padding:2px 4px; border:1px solid #ff6b00; white-space:nowrap; }
        .calibration-panel { margin-top:20px; padding:15px; background:#fff3cd; border-left:4px solid #ffc107; border-radius:4px; }
        .calibration-panel input { width:80px; padding:5px; margin:0 10px; }
        .calibration-panel button { padding:8px 15px; margin:5px; background:#007bff; color:white; border:none; border-radius:4px; cursor:pointer; }
        :root { --calib-top:${calib.top}mm; --calib-left:${calib.left}mm; }
        .field.ordre-paiement{top:calc(18mm+var(--calib-top));left:calc(120mm+var(--calib-left));width:80mm;font-size:10pt;font-weight:600}
        .field.date-echeance{top:calc(45mm+var(--calib-top));left:calc(150mm+var(--calib-left));width:50mm;font-size:11pt}
        .field.montant{top:calc(70mm+var(--calib-top));left:calc(140mm+var(--calib-left));width:60mm;font-size:12pt;font-weight:bold;text-align:right}
        .field.monnaie{top:calc(70mm+var(--calib-top));left:calc(198mm+var(--calib-left));width:12mm;font-size:11pt}
        .field.montant-lettres{top:calc(77mm+var(--calib-top));left:calc(10mm+var(--calib-left));width:190mm;font-size:11pt;font-style:italic;white-space:normal;word-wrap:break-word}
        .field.code-itab{top:calc(88mm+var(--calib-top));left:calc(118mm+var(--calib-left));width:20mm;font-size:10pt}
        .field.code-agence{top:calc(88mm+var(--calib-top));left:calc(140mm+var(--calib-left));width:20mm;font-size:10pt}
        .field.numero-compte{top:calc(88mm+var(--calib-top));left:calc(162mm+var(--calib-left));width:38mm;font-size:10pt}
        .field.banque{top:calc(100mm+var(--calib-top));left:calc(10mm+var(--calib-left));width:190mm;font-size:11pt}
        .field.a-lordre-de{top:calc(110mm+var(--calib-top));left:calc(10mm+var(--calib-left));width:190mm;font-size:11pt}
        .field.payeur{top:calc(120mm+var(--calib-top));left:calc(10mm+var(--calib-left));width:190mm;font-size:11pt}
        .field.aval-field{top:calc(125mm+var(--calib-top));left:calc(10mm+var(--calib-left));width:190mm;font-size:11pt}
        .field.tireur{top:calc(130mm+var(--calib-top));left:calc(10mm+var(--calib-left));width:190mm;font-size:11pt}
        .field.tire{top:calc(140mm+var(--calib-top));left:calc(10mm+var(--calib-left));width:190mm;font-size:11pt}
        .field.nom-cedant{top:calc(150mm+var(--calib-top));left:calc(10mm+var(--calib-left));width:190mm;font-size:11pt}
        .field.lieu-creation{top:calc(162mm+var(--calib-top));left:calc(10mm+var(--calib-left));width:85mm;font-size:10pt}
        .field.date-creation{top:calc(162mm+var(--calib-top));left:calc(100mm+var(--calib-left));width:50mm;font-size:10pt}
        .field.echeance-duplicate{top:calc(162mm+var(--calib-top));left:calc(155mm+var(--calib-left));width:45mm;font-size:10pt}
        .field.valeur-en{top:calc(172mm+var(--calib-top));left:calc(10mm+var(--calib-left));width:85mm;font-size:10pt}
        .field.domiciliation{top:calc(182mm+var(--calib-top));left:calc(10mm+var(--calib-left));width:190mm;font-size:11pt}
        .field.protestable{top:calc(195mm+var(--calib-top));left:calc(10mm+var(--calib-left));width:5mm;height:5mm;line-height:5mm;text-align:center;font-size:13pt;font-weight:bold}
        .field.acceptation{top:calc(203mm+var(--calib-top));left:calc(10mm+var(--calib-left));width:5mm;height:5mm;line-height:5mm;text-align:center;font-size:13pt;font-weight:bold}
        .field.avail{top:calc(211mm+var(--calib-top));left:calc(10mm+var(--calib-left));width:5mm;height:5mm;line-height:5mm;text-align:center;font-size:13pt;font-weight:bold}
        .field.protestable.checked::before,.field.acceptation.checked::before,.field.avail.checked::before{content:"X";display:block}
    </style>
</head>
<body>
    <div class="preview-container">
        <h2 style="text-align:center;color:#1b2a4a;margin-bottom:16px;font-family:Arial,sans-serif">Aperçu — Grille de calibration</h2>
        <div>${document.getElementById('printArea').innerHTML}</div>
        <div class="calibration-panel">
            <strong>Calibration :</strong><br>
            <label>Décalage vertical: <input type="number" id="calibTop" value="${calib.top}" step="0.5"> mm</label>
            <label>Décalage horizontal: <input type="number" id="calibLeft" value="${calib.left}" step="0.5"> mm</label><br>
            <button onclick="applyCalibration()">Appliquer</button>
            <button onclick="resetCalibration()">Réinitialiser</button>
        </div>
    </div>
    <script>
        document.querySelectorAll('.field').forEach(f => {
            const label = [...f.classList].find(c=>c!=='field').replace(/-/g,' ');
            f.setAttribute('data-label', label);
        });
        function applyCalibration() {
            const t = document.getElementById('calibTop').value, l = document.getElementById('calibLeft').value;
            localStorage.setItem('${CONFIG.storageKeys.calibration.top}', t+'mm');
            localStorage.setItem('${CONFIG.storageKeys.calibration.left}', l+'mm');
            alert('Calibration sauvegardée !');
            window.opener && window.opener.location.reload();
        }
        function resetCalibration() {
            localStorage.removeItem('${CONFIG.storageKeys.calibration.top}');
            localStorage.removeItem('${CONFIG.storageKeys.calibration.left}');
            document.getElementById('calibTop').value = 0;
            document.getElementById('calibLeft').value = 0;
            alert('Réinitialisé !');
        }
    <\/script>
</body>
</html>`;
    }

    // ── Impression ────────────────────────────────────────
    print() {
        if (!this.validateForm()) {
            this.showError('Veuillez remplir tous les champs obligatoires');
            return;
        }

        const data = this.getFormData();
        this.fillPrintArea(data);
        CalibrationManager.load();

        const confirmed = confirm(
            'Instructions d\'impression:\n\n' +
            '1. Placez le formulaire officiel dans l\'imprimante\n' +
            '2. Configurez: Format A4, Marges 0mm, Échelle 100%\n' +
            '3. Cliquez sur OK pour imprimer\n\n' +
            'Continuer ?'
        );

        if (confirmed) window.print();
    }

    // ── Réinitialiser ─────────────────────────────────────
    reset() {
        if (confirm('Êtes-vous sûr de vouloir réinitialiser tous les champs ?')) {
            this.form.reset();
            document.getElementById('montantLettres').value = '';
            document.querySelectorAll('.field').forEach(field => {
                field.textContent = '';
                field.classList.remove('checked');
            });
            // Effacer aussi les données sauvegardées pour ne pas recharger au prochain démarrage
            localStorage.removeItem(CONFIG.storageKeys.formData);
            this.setDefaultDates();
        }
    }

    saveData() {
        const data = this.getFormData();
        localStorage.setItem(CONFIG.storageKeys.formData, JSON.stringify(data));
    }

    loadSavedData() {
        try {
            const saved = localStorage.getItem(CONFIG.storageKeys.formData);
            if (saved) {
                const data = JSON.parse(saved);
                Object.entries(data).forEach(([key, value]) => {
                    const field = document.getElementById(key);
                    if (field) {
                        if (field.type === 'checkbox') field.checked = value;
                        else field.value = value;
                    }
                });
                this.updateMontantEnLettres(data.montant || '');
            }
        } catch (e) {
            console.error('Erreur lors du chargement des données:', e);
        }
    }

    showError(message) {
        alert(message);
    }
}

// ============================================
// INITIALISATION
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    CalibrationManager.load();

    const formManager = new FormManager();


    // Styles d'erreur
    const style = document.createElement('style');
    style.textContent = `.form-group input.error { border-color: #dc3545 !important; box-shadow: 0 0 0 3px rgba(220,53,69,0.1) !important; }`;
    document.head.appendChild(style);
});
