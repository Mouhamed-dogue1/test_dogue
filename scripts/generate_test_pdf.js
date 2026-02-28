const { jsPDF } = require('jspdf');
// Enregistrer/autoloader le plugin autotable sous Node
const autoTablePlugin = require('jspdf-autotable');
if (typeof autoTablePlugin === 'function') {
  try { autoTablePlugin(jsPDF); } catch (e) { /* ignore if already applied */ }
}
const fs = require('fs');

// Données d'exemple
const sample = [
  { employee: 'xs8025adulsfb65', type: 'in', amount: 5000, created: new Date().toISOString(), description: 'Vente', method: 'Espèces' },
  { employee: '9us055y9yhwzjyd', type: 'out', amount: 2000, created: new Date().toISOString(), description: 'Achat', method: 'Carte' },
  { employee: 'w9hz4hjf0oc2gl0', type: 'in', amount: 12000, created: new Date().toISOString(), description: 'Vente client', method: 'Mobile' },
];

const nameMap = {
  'xs8025adulsfb65': 'Yaye fatou kante',
  '9us055y9yhwzjyd': 'Aissatou keita',
  'w9hz4hjf0oc2gl0': 'Samba sy'
};

const EMPLOYEE_COLORS = {
  'xs8025adulsfb65': { bg: [240,249,255] }, // approximations
  '9us055y9yhwzjyd': { bg: [254,243,199] },
  'w9hz4hjf0oc2gl0': { bg: [254,202,202] },
};

function getEmployeeColorRgb(id){
  return (EMPLOYEE_COLORS[id] && EMPLOYEE_COLORS[id].bg) || [250,250,250];
}

const doc = new jsPDF();
let yPos = 15;
const pageWidth = doc.internal.pageSize.getWidth();
const marginLeft = 10;

doc.setFontSize(16);
doc.setFont(undefined, 'bold');
doc.text('TABLEAU DES OPERATIONS - TEST', pageWidth/2, yPos, { align: 'center' });
yPos += 10;

doc.setFontSize(10);
doc.setFont(undefined, 'normal');
doc.text(`Généré le: ${new Date().toLocaleDateString('fr-FR')}`, marginLeft, yPos);

yPos += 8;

const tableData = sample.map(op => {
  return [
    nameMap[op.employee] || 'N/A',
    op.type === 'in' ? '✅ ENTRÉE' : '❌ SORTIE',
    op.method,
    (op.type === 'in' ? '+' : '-') + op.amount.toLocaleString('fr-FR') + ' FCFA',
    new Date(op.created).toLocaleString('fr-FR')
  ];
});

// Dessiner un tableau simple (manuellement) compatible Node
const pageHeight = doc.internal.pageSize.getHeight();
const colX = [marginLeft, marginLeft + 50, marginLeft + 95, marginLeft + 150, marginLeft + 195];
const colWidths = [45, 45, 55, 45, 60];

// En-tête
doc.setFillColor(31,41,55);
doc.setTextColor(255,255,255);
doc.setFont(undefined, 'bold');
doc.setFontSize(10);
doc.rect(marginLeft, yPos - 6, colWidths.reduce((a,b)=>a+b,0), 8, 'F');
const headers = ['Employé','Type','Moyen','Montant','Date'];
for(let i=0;i<headers.length;i++){
  doc.text(headers[i], colX[i]+2, yPos);
}
yPos += 10;

doc.setFont(undefined, 'normal');
doc.setTextColor(0,0,0);
doc.setFontSize(9);

tableData.forEach((row, idx) => {
  if(yPos > pageHeight - 30){
    doc.addPage();
    yPos = 20;
  }

  const empId = sample[idx].employee;
  const rgb = getEmployeeColorRgb(empId);
  doc.setFillColor(rgb[0], rgb[1], rgb[2]);
  doc.rect(marginLeft, yPos - 6, colWidths.reduce((a,b)=>a+b,0), 8, 'F');

  // Texte
  for(let i=0;i<row.length;i++){
    const text = String(row[i]);
    doc.text(text, colX[i]+2, yPos);
  }

  yPos += 10;
});

const output = doc.output('arraybuffer');
fs.writeFileSync('test-operations.pdf', Buffer.from(output));
console.log('Fichier généré: test-operations.pdf');
