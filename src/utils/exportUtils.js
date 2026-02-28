import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

// Couleurs pour différencier les employés
const EMPLOYEE_COLORS = {
  'xs8025adulsfb65': { bg: 'FFF0F9FF', text: 'FF0369A1' }, // Bleu clair
  '9us055y9yhwzjyd': { bg: 'FFFEF3C7', text: 'FFB45309' }, // Jaune clair
  'w9hz4hjf0oc2gl0': { bg: 'FFFECACA', text: 'FFB91C1C' }, // Rose clair
};

const getEmployeeColor = (employeeId) => {
  return EMPLOYEE_COLORS[employeeId] || { bg: 'FFFAFAFA', text: 'FF000000' };
};

// Export to Excel - Exactement comme le tableau du dashboard
export const exportToExcel = (data, filename = 'operations.xlsx', employeeNameMap = {}) => {
  // Grouper par moyen de paiement comme le dashboard
  const groupedByPayment = data.reduce((groups, op) => {
    const methodName = op.expand?.payment_method?.name || 'N/A';
    if (!groups[methodName]) {
      groups[methodName] = [];
    }
    groups[methodName].push(op);
    return groups;
  }, {});

  // Trier les groupes
  const sortedGroups = Object.entries(groupedByPayment).sort(([a], [b]) => a.localeCompare(b));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([]);

  let currentRow = 0;

  // Titre
  XLSX.utils.sheet_add_aoa(ws, [['TABLEAU DES OPÉRATIONS']], { origin: currentRow });
  ws[XLSX.utils.encode_cell({ r: currentRow, c: 0 })].s = {
    font: { bold: true, sz: 14 },
    fill: { fgColor: { rgb: 'FFFEF3C7' } },
  };
  currentRow++;

  // Date
  XLSX.utils.sheet_add_aoa(ws, [['Généré le:', new Date().toLocaleDateString('fr-FR')]], { origin: currentRow });
  currentRow += 2;

  // Pour chaque moyen de paiement
  sortedGroups.forEach(([methodName, operations]) => {
    // En-tête du groupe
    XLSX.utils.sheet_add_aoa(ws, [['💳 ' + methodName]], { origin: currentRow });
    const methodCell = XLSX.utils.encode_cell({ r: currentRow, c: 0 });
    ws[methodCell].s = {
      font: { bold: true, sz: 12, color: { rgb: 'FFFFFFFF' } },
      fill: { fgColor: { rgb: 'FF1F2937' } },
    };
    currentRow++;

    // En-têtes des colonnes de détail
    const detailHeaders = ['📊 Type', '💵 Montant', '📝 Description', '👤 Employé', '🕒 Heure'];
    XLSX.utils.sheet_add_aoa(ws, [detailHeaders], { origin: currentRow });

    // Style des en-têtes
    for (let i = 0; i < detailHeaders.length; i++) {
      const cell = XLSX.utils.encode_cell({ r: currentRow, c: i });
      ws[cell].s = {
        font: { bold: true, sz: 10, color: { rgb: 'FFFFFFFF' } },
        fill: { fgColor: { rgb: 'FF475569' } },
        border: {
          top: { style: 'thin', color: { rgb: 'FF94A3B8' } },
          bottom: { style: 'thin', color: { rgb: 'FF94A3B8' } },
          left: { style: 'thin', color: { rgb: 'FF94A3B8' } },
          right: { style: 'thin', color: { rgb: 'FF94A3B8' } }
        }
      };
    }
    currentRow++;

    // Opérations individuelles triées par date décroissante
    operations
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .forEach((op) => {
        const employeeName = employeeNameMap[op.employee] || op.expand?.employee?.name || 'N/A';
        const rowData = [
          op.type === 'in' ? '✅ ENTRÉE' : '❌ SORTIE',
          (op.type === 'in' ? '+' : '-') + op.amount.toLocaleString('fr-FR') + ' FCFA',
          op.description || 'Pas de description',
          employeeName,
          new Date(op.created).toLocaleString('fr-FR')
        ];

        XLSX.utils.sheet_add_aoa(ws, [rowData], { origin: currentRow });

        // Colorer selon l'employé
        const empColor = getEmployeeColor(op.employee);
        for (let i = 0; i < rowData.length; i++) {
          const cell = XLSX.utils.encode_cell({ r: currentRow, c: i });
          ws[cell].s = {
            font: { sz: 9 },
            fill: { fgColor: { rgb: empColor.bg } },
            border: {
              top: { style: 'thin', color: { rgb: 'FFE2E8F0' } },
              bottom: { style: 'thin', color: { rgb: 'FFE2E8F0' } },
              left: { style: 'thin', color: { rgb: 'FFE2E8F0' } },
              right: { style: 'thin', color: { rgb: 'FFE2E8F0' } }
            }
          };
        }
        currentRow++;
      });

    currentRow++; // Ligne vide entre groupes
  });

  // Ligne vide
  currentRow++;

  // Totaux généraux
  const totalIn = data.filter(op => op.type === 'in').reduce((sum, op) => sum + op.amount, 0);
  const totalOut = data.filter(op => op.type === 'out').reduce((sum, op) => sum + op.amount, 0);
  const totalBalance = totalIn - totalOut;

  XLSX.utils.sheet_add_aoa(ws, [['TOTAUX']], { origin: currentRow });
  currentRow++;
  XLSX.utils.sheet_add_aoa(ws, [['Encaissements:', totalIn.toLocaleString('fr-FR') + ' FCFA']], { origin: currentRow });
  currentRow++;
  XLSX.utils.sheet_add_aoa(ws, [['Décaissements:', totalOut.toLocaleString('fr-FR') + ' FCFA']], { origin: currentRow });
  currentRow++;
  XLSX.utils.sheet_add_aoa(ws, [['Solde:', totalBalance.toLocaleString('fr-FR') + ' FCFA']], { origin: currentRow });

  // Colonnes
  ws['!cols'] = [
    { wch: 15 },  // Type
    { wch: 18 },  // Montant
    { wch: 30 },  // Description
    { wch: 20 },  // Employé
    { wch: 22 },  // Heure
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Opérations');
  XLSX.writeFile(wb, filename);
};

// Export to PDF - Tableau avec colonnes, données affichées correctement
export const exportToPDF = (data, title = 'Tableau des opérations', filename = 'operations.pdf', employeeNameMap = {}) => {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let yPos = 15;
  const marginLeft = 10;

  // Titre
  doc.setFontSize(16);
  doc.setFont(undefined, 'bold');
  doc.text('TABLEAU DES OPÉRATIONS', pageWidth / 2, yPos, { align: 'center' });
  yPos += 10;

  // Date
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  doc.text(`Généré le: ${new Date().toLocaleDateString('fr-FR')}`, marginLeft, yPos);
  yPos += 8;

  // Trier par date décroissante
  const sortedData = [...data].sort((a, b) => new Date(b.created) - new Date(a.created));

  // Préparer les données en ARRAYS (colonnes en ordre)
  const tableDataArrays = sortedData.map((op) => {
    const employeeName = employeeNameMap[op.employee] || op.expand?.employee?.name || 'N/A';
    return [
      employeeName,
      op.type === 'in' ? '✅ ENTRÉE' : '❌ SORTIE',
      op.expand?.payment_method?.name || 'N/A',
      (op.type === 'in' ? '+' : '-') + op.amount.toLocaleString('fr-FR') + ' FCFA',
      new Date(op.created).toLocaleString('fr-FR')
    ];
  });

  // Positions des colonnes et largeurs
  const colX = [marginLeft, marginLeft + 40, marginLeft + 75, marginLeft + 120, marginLeft + 160];
  const colWidths = [38, 35, 45, 40, 45];
  const tableWidth = colWidths.reduce((a, b) => a + b, 0);

  // En-tête du tableau
  doc.setFillColor(31, 41, 55);
  doc.setTextColor(255, 255, 255);
  doc.setFont(undefined, 'bold');
  doc.setFontSize(9);
  doc.rect(marginLeft, yPos - 5, tableWidth, 7, 'F');
  const headers = ['Employé', 'Type', 'Moyen', 'Montant', 'Date'];
  for (let i = 0; i < headers.length; i++) {
    doc.text(headers[i], colX[i] + 1, yPos);
  }
  yPos += 8;

  doc.setFont(undefined, 'normal');
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(8);

  // Boucle sur les données
  tableDataArrays.forEach((rowArray, idx) => {
    if (yPos > pageHeight - 25) {
      doc.addPage();
      yPos = 15;
      // Répéter l'en-tête
      doc.setFillColor(31, 41, 55);
      doc.setTextColor(255, 255, 255);
      doc.setFont(undefined, 'bold');
      doc.setFontSize(9);
      doc.rect(marginLeft, yPos - 5, tableWidth, 7, 'F');
      for (let i = 0; i < headers.length; i++) {
        doc.text(headers[i], colX[i] + 1, yPos);
      }
      yPos += 8;
      doc.setFont(undefined, 'normal');
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(8);
    }

    // Couleur de fond selon l'employé
    const empColorHex = getEmployeeColor(sortedData[idx].employee).bg;
    const rgb = empColorHex.match(/[A-Fa-f0-9]{2}/g).slice(0, 3).map(x => parseInt(x, 16));
    doc.setFillColor(rgb[0], rgb[1], rgb[2]);
    doc.rect(marginLeft, yPos - 5, tableWidth, 7, 'F');

    // Afficher les données (rowArray est maintenant un vrai array)
    doc.setTextColor(0, 0, 0);
    for (let i = 0; i < rowArray.length; i++) {
      const text = String(rowArray[i]).substring(0, 20); // Limiter la longueur du texte
      doc.text(text, colX[i] + 1, yPos);
    }

    yPos += 7;
  });

  // Totaux
  if (yPos > pageHeight - 25) {
    doc.addPage();
    yPos = 15;
  }

  const finalYPos = yPos + 6;
  doc.setFont(undefined, 'bold');
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);

  const totalIn = data.filter(op => op.type === 'in').reduce((sum, op) => sum + op.amount, 0);
  const totalOut = data.filter(op => op.type === 'out').reduce((sum, op) => sum + op.amount, 0);
  const totalBalance = totalIn - totalOut;

  doc.text('TOTAUX GÉNÉRAUX', marginLeft, finalYPos);
  doc.setFont(undefined, 'normal');
  doc.setFontSize(10);
  doc.text(`Encaissements: ${totalIn.toLocaleString('fr-FR')} FCFA`, marginLeft + 2, finalYPos + 6);
  doc.text(`Décaissements: ${totalOut.toLocaleString('fr-FR')} FCFA`, marginLeft + 2, finalYPos + 11);

  doc.setFont(undefined, 'bold');
  if (totalBalance >= 0) {
    doc.setTextColor(34, 197, 94);
  } else {
    doc.setTextColor(239, 68, 68);
  }
  doc.text(`Solde Net: ${totalBalance.toLocaleString('fr-FR')} FCFA`, marginLeft + 2, finalYPos + 16);

  doc.save(filename);
};

// Export summary to PDF (for admin dashboard)
export const exportSummaryToPDF = (totals, byPaymentMethod, filename = 'resume-caisse.pdf', employees = []) => {
  const doc = new jsPDF();
  let yPos = 15;
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginLeft = 10;

  // Titre
  doc.setFontSize(18);
  doc.setFont(undefined, 'bold');
  doc.text('RÉSUMÉ DE LA CAISSE', pageWidth / 2, yPos, { align: 'center' });
  yPos += 12;

  // Date
  doc.setFontSize(11);
  doc.setFont(undefined, 'normal');
  doc.text(`Date: ${new Date().toLocaleDateString('fr-FR')}`, marginLeft, yPos);
  yPos += 10;

  // Totaux
  doc.setFontSize(13);
  doc.setFont(undefined, 'bold');
  doc.text('Totaux du jour:', marginLeft, yPos);
  yPos += 8;

  doc.setFontSize(11);
  doc.setFont(undefined, 'normal');
  doc.text(`Encaissements: ${totals.totalIn.toLocaleString('fr-FR')} FCFA`, marginLeft + 5, yPos);
  yPos += 6;
  doc.text(`Décaissements: ${totals.totalOut.toLocaleString('fr-FR')} FCFA`, marginLeft + 5, yPos);
  yPos += 6;
  doc.setFont(undefined, 'bold');
  const balance = totals.totalIn - totals.totalOut;
  doc.text(`Solde: ${balance.toLocaleString('fr-FR')} FCFA`, marginLeft + 5, yPos);
  yPos += 12;

  // Tableau par moyen de paiement
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text('Détail par moyen de paiement:', marginLeft, yPos);
  yPos += 8;

  // En-têtes du tableau
  const colWidth1 = 60;
  const colWidth2 = 35;
  const colWidth3 = 35;
  const colWidth4 = 35;

  doc.setFillColor(41, 128, 185);
  doc.setTextColor(255, 255, 255);
  doc.setFont(undefined, 'bold');
  doc.setFontSize(9);

  doc.rect(marginLeft, yPos - 6, colWidth1, 6, 'F');
  doc.text('Moyen de paiement', marginLeft + 2, yPos - 2);

  doc.rect(marginLeft + colWidth1, yPos - 6, colWidth2, 6, 'F');
  doc.text('Encaissements', marginLeft + colWidth1 + 2, yPos - 2);

  doc.rect(marginLeft + colWidth1 + colWidth2, yPos - 6, colWidth3, 6, 'F');
  doc.text('Décaissements', marginLeft + colWidth1 + colWidth2 + 2, yPos - 2);

  doc.rect(marginLeft + colWidth1 + colWidth2 + colWidth3, yPos - 6, colWidth4, 6, 'F');
  doc.text('Solde', marginLeft + colWidth1 + colWidth2 + colWidth3 + 2, yPos - 2);

  yPos += 8;

  // Données du tableau
  doc.setTextColor(0, 0, 0);
  doc.setFont(undefined, 'normal');
  doc.setFontSize(9);

  let alternateRow = false;
  Object.entries(byPaymentMethod).forEach(([method, amounts]) => {
    const methodBalance = amounts.in - amounts.out;

    if (alternateRow) {
      doc.setFillColor(245, 245, 245);
      doc.rect(marginLeft, yPos - 5, colWidth1 + colWidth2 + colWidth3 + colWidth4, 6, 'F');
    }

    doc.text(method, marginLeft + 2, yPos);
    doc.text(amounts.in.toLocaleString('fr-FR') + ' FCFA', marginLeft + colWidth1 + 2, yPos);
    doc.text(amounts.out.toLocaleString('fr-FR') + ' FCFA', marginLeft + colWidth1 + colWidth2 + 2, yPos);
    doc.text(methodBalance.toLocaleString('fr-FR') + ' FCFA', marginLeft + colWidth1 + colWidth2 + colWidth3 + 2, yPos);

    yPos += 6;
    alternateRow = !alternateRow;
  });

  yPos += 8;

  // Tableau des employés
  if (employees && employees.length > 0) {
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.text('Employés:', marginLeft, yPos);
    yPos += 8;

    const colWidthEmp1 = 50;
    const colWidthEmp2 = 60;
    const colWidthEmp3 = 25;

    doc.setFillColor(34, 197, 94);
    doc.setTextColor(255, 255, 255);
    doc.setFont(undefined, 'bold');
    doc.setFontSize(9);

    doc.rect(marginLeft, yPos - 6, colWidthEmp1, 6, 'F');
    doc.text('Nom', marginLeft + 2, yPos - 2);

    doc.rect(marginLeft + colWidthEmp1, yPos - 6, colWidthEmp2, 6, 'F');
    doc.text('Email', marginLeft + colWidthEmp1 + 2, yPos - 2);

    doc.rect(marginLeft + colWidthEmp1 + colWidthEmp2, yPos - 6, colWidthEmp3, 6, 'F');
    doc.text('Rôle', marginLeft + colWidthEmp1 + colWidthEmp2 + 2, yPos - 2);

    yPos += 8;

    doc.setTextColor(0, 0, 0);
    doc.setFont(undefined, 'normal');
    doc.setFontSize(9);

    alternateRow = false;
    employees.forEach((emp) => {
      if (alternateRow) {
        doc.setFillColor(245, 245, 245);
        doc.rect(marginLeft, yPos - 5, colWidthEmp1 + colWidthEmp2 + colWidthEmp3, 6, 'F');
      }

      doc.text(emp.name || 'N/A', marginLeft + 2, yPos);
      doc.text(emp.email || 'N/A', marginLeft + colWidthEmp1 + 2, yPos);
      doc.text(emp.role || 'N/A', marginLeft + colWidthEmp1 + colWidthEmp2 + 2, yPos);

      yPos += 6;
      alternateRow = !alternateRow;
    });
  }

  doc.save(filename);
};