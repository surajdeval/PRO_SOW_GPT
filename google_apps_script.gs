// === CONSTANTS ===
const allSuites = ['PRO', 'FIN', 'PLC', 'EAM', 'B&P', 'UB'];
const PLCIntegrations = ['MAT', 'GIS & Flags', 'Acct & Fin Export', 'Record Data Export', 'Data Migration','Form Field Mapping', 'Tax Delinquency Integration', 'Document Migration', 'Document Management Interface', 'Advanced Reporting Integration', 'Bluebeam', 'State Contractor Integration', 'SSO', 'Autofills', 'Test Environment'];
const PLCServiceAreas = ['Building and Inspectional', 'Planning and Zoning', 'Fire', 'Code Enforcement','Business Licensing','Public Works','Health', 'Others'];
const PLCTraining = ['Admin', 'End-User', 'Hyper Adopt', 'End-User-Launch', 'Validation-Discovery', 'Configuration'];
const PROUseCases = [
  'Solicitation Development',
  'Supplier Engagement',
  'Reverse Auctions',
  'Request Management',
  'Contract Management'
];

const EmailList = [
  {name:'EJ Marin', email:'emarin@opengov.com'},
  {name:'A.C. Long', email:'along@opengov.com'},
  {name:'Sidney Barnes', email:'sbarnes@opengov.com'},
  {name:'Suraj Deval', email:'sdeval@opengov.com'}
];

const plcTemplate = '1132FroEGhpgByMtvILusaQIMlpjzk7_2z-mulSik8eU';
const proTemplate = '1TZbXCDBcWGCr7Qrojto8-GXvNC4nikKTm7AnnlaTIKY';
const eamTemplate = '1XjRe-vnmamp9Y7GrOH7Lhd7mV-fQAJ9MfjLvo1w5R6M';
const bnpTemplate = '1XROpf63nCGkXR6gxqfG7UnMisqPg5efeZTwCoTc1fvA';

const dataSpreadsheetID = '1AbVdAvu5p5OZaztxIKPEkxaLPN9d7lYD-IVpxCWr3JE';
const incomingDataSpreadsheetID = '1PmS2mOIZUf9n_gamcUQLiKt2USUtmxbsK5xV4PVarRU';

const plcFolderID = '1UqWhMsxJecY8zwxAuoyOOHfQz9ygMhIj';
const eamFolderID = '1ksLZE4i-5_7iNkVg5jby7T4VWwMtGLM8';
const proFolderID = '1XzfnFuT4hICellLQEcE38ZkEvi9SSun0';
const bnpFolderID = '1uuWJxBjCllimIx-DqraJ7VOpX86yy-iq';

// === UTILITIES ===
function getTargetFolder(suite) {
  console.log('getTargetFolder → suite:', suite);
  switch ((suite || '').toUpperCase()) {
    case 'PLC': return plcFolderID;
    case 'EAM': return eamFolderID;
    case 'PRO': return proFolderID;
    case 'B&P': return bnpFolderID;
    default:
      console.error('getTargetFolder ❌ Unknown suite:', suite);
      throw new Error('Unknown suite: ' + suite);
  }
}

function getVersion(parentFolder, psRequestNumber) {
  console.log('getVersion → folder:', parentFolder.getName(), 'psRequestNumber:', psRequestNumber);
  const folders = parentFolder.getFolders();
  let version = 1;
  while (folders.hasNext()) {
    const folder = folders.next();
    if (folder.getName().includes('_' + psRequestNumber + '.')) {
      version++;
    }
  }
  console.log('getVersion → determined version:', version);
  return version;
}

function getEmailAddress(createdBy) {
  console.log('getEmailAddress → createdBy:', createdBy);
  const person = EmailList.find(entry => entry.name === createdBy);
  const email = person ? person.email : null;
  console.log('getEmailAddress → email:', email);
  return email;
}

function addDates(inputs) {
  console.log('addDates → before adding:', inputs);
  const updatedInputs = {...inputs};
  const tz = 'America/New_York';
  const now = new Date();

  updatedInputs.creation_date = Utilities.formatDate(now, tz, 'MM/dd/yyyy');
  const expDate = new Date(now);
  expDate.setDate(now.getDate() + 90);
  updatedInputs.sow_expiration_date = Utilities.formatDate(expDate, tz, 'MM/dd/yyyy');

  console.log('addDates → after adding:', updatedInputs);
  return updatedInputs;
}

function getTemplateID(suite) {
  console.log('getTemplateID → suite:', suite);
  switch ((suite || '').toUpperCase()) {
    case 'PLC': return plcTemplate;
    case 'EAM': return eamTemplate;
    case 'B&P': return bnpTemplate;
    case 'PRO': return proTemplate;
    default:
      console.error('getTemplateID ❌ Unknown suite:', suite);
      throw new Error('Unknown suite: ' + suite);
  }
}

function getInputs(incomingData) {
  console.log('getInputs → raw incomingData:', incomingData);
  const data = incomingData[1];
  const headers = incomingData[0];
  let inputs = headers.reduce((obj, header, index) => {
    obj[header] = data[index];
    return obj;
  }, {});
  console.log('getInputs → mapped inputs before suite-specific:', inputs);

  switch ((inputs.applicable_suite || '').toUpperCase()) {
    case 'PLC':
      console.log('getInputs → processing PLC inputs');
      inputs.requestType = 'Packaged Service';
      inputs.packageType = inputs.package_name;
      inputs.serviceAreas = inputs.service_areas.split(';').map(area => {
        const [areaName, permitStr] = area.split(':');
        return {name: areaName, permits: permitStr.split('|')};
      });
      inputs.configurationItems = inputs.configuration_items.split(';').map(item => {
        const [name, value] = item.split(':');
        return {name, value: value || null};
      });
      inputs.training = inputs.training_onsites.split(';').map(training => {
        const [type, units] = training.split(':');
        return {type, units: parseInt(units)};
      });
      break;

    case 'EAM':
    case 'B&P':
      console.log('getInputs → processing EAM/B&P inputs');
      inputs.requestType = inputs.package_name || 'Custom Service';
      break;

    case 'PRO':
      console.log('getInputs → processing PRO inputs');
      inputs.packageType = inputs.package_name || 'Standard';
        // Get Supplier Engagement Hours from G2
        const sheet = SpreadsheetApp.openById(incomingDataSpreadsheetID).getSheetByName('Incoming Data');
        const G2Value = sheet.getRange('G2').getValue();
        const rawHours = parseFloat(G2Value || 0);
        inputs.supplierEngagementHours = isNaN(rawHours) ? 0 : rawHours;
        // Get Reverse Auctions from M2 (Yes/No logic)
        const m2Value = (sheet.getRange('M2').getValue() || '').toString().trim().toLowerCase();
        inputs.reverseAuctionHours = (m2Value === 'yes') ? 1 : 0;

        // Get Contract Management hours from H2
        const h2Value = sheet.getRange('H2').getValue();
        const rawContract = parseFloat(h2Value || 0);
        inputs.contractManagementHours = isNaN(rawContract) ? 0 : rawContract;

        // Get Request management from K2 
        const k2Value = sheet.getRange('K2').getValue();
        const rawRequest = parseFloat(k2Value || 0);
        inputs.requestManagementHours = isNaN(rawRequest) ? 0 : rawRequest;

        // Get procurement training from I2
        const i2Value = sheet.getRange('I2').getValue();
        const rawTraining = parseFloat(i2Value || 0);
        inputs.procurementTrainingHours = isNaN(rawTraining) ? 0 : rawTraining;
        // Get Hyper Adopt from J2 
        const j2Value = sheet.getRange('J2').getValue();
        const rawHyper = parseFloat(j2Value || 0);
        inputs.hyperAdoptHours = isNaN(rawHyper) ? 0 : rawHyper;
        // Get Docusign from L2 
        const l2Value = sheet.getRange('L2').getValue();
        const rawDocusign = parseFloat(l2Value || 0);
        inputs.docusignHours = isNaN(rawDocusign) ? 0 : rawDocusign;
        console.log('Parsed hyperAdoptHours from J2:', inputs.hyperAdoptHours);
        console.log('Parsed procurementTrainingHours from I2:', inputs.procurementTrainingHours);
        console.log('Parsed reverseAuctionHours from H2:', inputs.reverseAuctionHours);
        console.log('Parsed supplierEngagementHours from G2:', inputs.supplierEngagementHours);
        console.log('Parsed requestManagementHours from K2:', inputs.requestManagementHours);
        console.log('Parsed DocusignsignHours from L2:', inputs.docusignHours);
      if (inputs.pro_usecases) {
        inputs.useCases = inputs.pro_usecases
          .split(',')
          .map(useCase => useCase.trim());
      } else {
        inputs.useCases = [];
      }
      if (inputs.reverseAuctionHours > 0 && !inputs.useCases.includes('Reverse Auctions')) 
      {
       inputs.useCases.push('Reverse Auctions');
       }
      if (inputs.requestManagementHours > 0 && !inputs.useCases.includes('Request Management')) 
      {
        inputs.useCases.push('Request Management');
       }
      break;

    default:
      console.warn('getInputs ⚠️ Unknown suite, no specific processing:', inputs.applicable_suite);
  }

  const withDates = addDates(inputs);
  console.log('getInputs → final inputs:', withDates);
  return withDates;
}

function numberToWord(num, format = 'default') {
  console.log('numberToWord →', num, format);
  const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const teens = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];

  function toWords(n) {
    if (n === 0) return 'zero';
    let result = '';
    if (n >= 100) {
      result += ones[Math.floor(n / 100)] + ' hundred';
      n %= 100;
      if (n > 0) result += ' and ';
    }
    if (n >= 10 && n < 20) {
      result += teens[n - 10];
    } else {
      if (n >= 20) {
        result += tens[Math.floor(n / 10)];
        n %= 10;
        if (n > 0) result += '-';
      }
      if (n > 0) result += ones[n];
    }
    return result;
  }

  const word = toWords(num);
  const formatted = format === 'day' ? `${word}-day (${num}-day)` : `${word} (${num})`;
  console.log('numberToWord → result:', formatted);
  return formatted;
}

// === DOCUMENT PROCESSING ===
function replaceDocText(docBody, inputs) {
  console.log('replaceDocText → start, inputs:', inputs);
  Object.entries(inputs).forEach(([key, val]) => {
    if (typeof val === 'string' || typeof val === 'number') {
      docBody.replaceText(`{{${key}}}`, val.toString());
      console.log(`  replaced {{${key}}} → ${val}`);
    }
  });

  if (inputs.configurationItems) {
    inputs.configurationItems.forEach(item => {
      if (item.value) {
        docBody.replaceText(`{{${item.name}_value}}`, item.value.toString());
        console.log(`  replaced {{${item.name}_value}} → ${item.value}`);
      }
    });
  }

  if (inputs.training) {
    inputs.training.forEach(item => {
      const placeholder = `{{${item.type}_units}}`;
      const value = numberToWord(item.units, item.type === "On-Site" ? "day" : "default");
      docBody.replaceText(placeholder, value);
      console.log(`  replaced ${placeholder} → ${value}`);
    });
  }

  if (inputs.serviceAreas) {
    inputs.serviceAreas.forEach((sa) => {
      const area = sa.name.trim().replace(/\s+/g, "_");
      docBody.replaceText(`{{${area}_records_count}}`, numberToWord(sa.permits.length));
      console.log(`  replaced {{${area}_records_count}} → ${sa.permits.length}`);
      sa.permits.forEach((permit, i) => {
        docBody.replaceText(`{{${area}_records${i + 1}}}`, permit);
        console.log(`  replaced {{${area}_records${i + 1}}} → ${permit}`);
      });
    });
  }
  console.log('replaceDocText → done');
}

function removeParagraph(docBody, inputs) {
  console.log('removeParagraph → start, suite:', inputs.applicable_suite);
  const sectionsToRemove = allSuites.filter(suite => suite !== inputs.applicable_suite);

  if (inputs.applicable_suite === 'PLC') {
    const configuredIntegrations = inputs.configurationItems.map(item => item.name);
    const configuredTraining = inputs.training.map(item => item.type);
    const configuredServiceAreas = inputs.serviceAreas.map(area => area.name);

    PLCIntegrations.forEach(i => { if (!configuredIntegrations.includes(i)) sectionsToRemove.push(i); });
    PLCTraining.forEach(t => { if (!configuredTraining.includes(t)) sectionsToRemove.push(t); });
    PLCServiceAreas.forEach(sa => { if (!configuredServiceAreas.includes(sa)) sectionsToRemove.push(sa); });
  }

  sectionsToRemove.forEach(section => {
    console.log('  checking removal for section:', section);
    let startTag;
    while ((startTag = docBody.findText(`{{${section}}}`)) !== null) {
      console.log('    found start tag for:', section);
      const startElem = startTag.getElement().getParent();
      let current = startElem;
      const toRemove = [];
      while (current && current.findText(`{{End ${section}}}`) === null) {
        toRemove.push(current);
        current = current.getNextSibling();
      }
      if (current) toRemove.push(current);
      toRemove.forEach(e => e.removeFromParent());
      console.log(`    removed section: ${section}`);
    }
  });
  console.log('removeParagraph → done');
}

function removePROUseCases(docBody, inputs) {
  console.log('removePROUseCases → activeUseCases:', inputs.useCases);
  if (!inputs.useCases) {
    console.log('  no useCases in inputs; skipping');
    return;
  }

  const toRemove = PROUseCases.filter(uc => !inputs.useCases.includes(uc));
  toRemove.forEach(section => {
    console.log('  removing PRO section:', section);
    while (docBody.findText(`{{${section}}}`) !== null) {
      const start = docBody.findText(`{{${section}}}`).getElement().getParent();
      let current = start;
      const elementsToRemove = [];
      while (current && current.findText(`{{End ${section}}}`) === null) {
        elementsToRemove.push(current);
        current = current.getNextSibling();
      }
      if (current) elementsToRemove.push(current);
      elementsToRemove.forEach(elem => elem.removeFromParent());
      console.log(`    removed block for ${section}`);
    }
  });
  console.log('removePROUseCases → done');
}

function removeSupplierEngagementSections(docBody, inputs) {
  console.log('removeSupplierEngagementSections → supplierEngagementHours:', inputs.supplierEngagementHours);
  if (inputs.supplierEngagementHours > 0) {
    console.log('  Keeping Supplier Engagement sections (hours > 0).');
    return;
  }

  const taggedSections = [
    'Vendor Portal',
  ];

  taggedSections.forEach(section => {
    let start;
    while ((start = docBody.findText(`{{${section}}}`)) !== null) {
      const startElem = start.getElement().getParent();
      let current = startElem;
      const toRemove = [];

      while (current && current.findText(`{{End ${section}}}`) === null) {
        toRemove.push(current);
        current = current.getNextSibling();
      }

      if (current) toRemove.push(current); // include the end tag line
      toRemove.forEach(p => {
        try {
          p.removeFromParent();
        } catch (e) {
          console.warn(`⚠️ Could not remove element in section "${section}":`, e);
        }
      });

      console.log(`✅ Removed section: ${section}`);
    }
  });

  console.log('✅ Completed Supplier Engagement section removals.');
}

function removeReverseAuctionsSection(docBody, inputs) {
  console.log('removeReverseAuctionsSection → reverseAuctionHours:', inputs.reverseAuctionHours);
  if (inputs.reverseAuctionHours > 0) {
    console.log('  Keeping Reverse Auctions section (hours > 0).');
    return;
  }

  let start;
  while ((start = docBody.findText('{{Reverse auctions}}')) !== null) {
    const startElem = start.getElement().getParent();
    let current = startElem;
    const toRemove = [];

    while (current && current.findText('{{End Reverse auctions}}') === null) {
      toRemove.push(current);
      current = current.getNextSibling();
    }

    if (current) toRemove.push(current); // also remove the {{End ...}} line

    toRemove.forEach(p => {
      try {
        p.removeFromParent();
      } catch (e) {
        console.warn('⚠️ Failed to remove element in Reverse Auctions block:', e);
      }
    });

    console.log('✅ Reverse Auctions section removed.');
  }
}

function removeContractManagementSection(docBody, inputs) {
  console.log('removeContractManagementSection → contractManagementHours:', inputs.contractManagementHours);
  if (inputs.contractManagementHours > 0) {
    console.log('  Keeping Contract Management section (hours > 0).');
    return;
  }

  let start;
  while ((start = docBody.findText('{{Contract Management}}')) !== null) {
    const startElem = start.getElement().getParent();
    let current = startElem;
    const toRemove = [];

    while (current && current.findText('{{End Contract Management}}') === null) {
      toRemove.push(current);
      current = current.getNextSibling();
    }

    if (current) toRemove.push(current); // also remove the end tag

    toRemove.forEach(p => {
      try {
        p.removeFromParent();
      } catch (e) {
        console.warn('⚠️ Could not remove Contract Management block:', e);
      }
    });

    console.log('✅ Contract Management section removed.');
  }
}

function removeRequestManagementSection(docBody, inputs) {
  console.log('removeRequestManagementSection → requestManagementHours:', inputs.requestManagementHours);
  if (inputs.requestManagementHours > 0) {
    console.log('  Keeping Request Management section (hours > 0).');
    return;
  }

  let start;
  while ((start = docBody.findText('{{Request Management}}')) !== null) {
    const startElem = start.getElement().getParent();
    let current = startElem;
    const toRemove = [];

    while (current && current.findText('{{End Request Management}}') === null) {
      toRemove.push(current);
      current = current.getNextSibling();
    }

    if (current) toRemove.push(current); // also remove the end tag

    toRemove.forEach(p => {
      try {
        p.removeFromParent();
      } catch (e) {
        console.warn('⚠️ Could not remove Request Management block:', e);
      }
    });

    console.log('✅ Request Management section removed.');
  }
}


function removeProcurementTrainingSection(docBody, inputs) {
  console.log('removeProcurementTrainingSection → procurementTrainingHours:', inputs.procurementTrainingHours);
  if (inputs.procurementTrainingHours > 0) {
    console.log('  Keeping Procurement Training section (hours > 0).');
    return;
  }

  let start;
  while ((start = docBody.findText('{{Procurement Training}}')) !== null) {
    const startElem = start.getElement().getParent();
    let current = startElem;
    const toRemove = [];

    while (current && current.findText('{{End Procurement Training}}') === null) {
      toRemove.push(current);
      current = current.getNextSibling();
    }

    if (current) toRemove.push(current); // also remove the end tag

    toRemove.forEach(p => {
      try {
        p.removeFromParent();
      } catch (e) {
        console.warn('⚠️ Could not remove Procurement Training block:', e);
      }
    });

    console.log('✅ Procurement Training section removed.');
  }
}

function removeHyperAdoptSection(docBody, inputs) {
  console.log('removeHyperAdoptSection → hyperAdoptHours:', inputs.hyperAdoptHours);
  if (inputs.hyperAdoptHours > 0) {
    console.log('  Keeping Hyper Adopt section (hours > 0).');
    return;
  }

  let start;
  while ((start = docBody.findText('{{Hyper Adopt}}')) !== null) {
    const startElem = start.getElement().getParent();
    let current = startElem;
    const toRemove = [];

    while (current && current.findText('{{End Hyper Adopt}}') === null) {
      toRemove.push(current);
      current = current.getNextSibling();
    }

    if (current) toRemove.push(current); // also remove the end tag

    toRemove.forEach(p => {
      try {
        p.removeFromParent();
      } catch (e) {
        console.warn('⚠️ Could not remove Hyper Adopt block:', e);
      }
    });

    console.log('✅ Hyper Adopt section removed.');
  }
}

function removeDocuSignSection(docBody, inputs) {
  console.log('removeDocuSignSection → docusignHours:', inputs.docusignHours);
  if (inputs.docusignHours > 0) {
    console.log('  Keeping DocuSign section (hours > 0).');
    return;
  }

  let start;
  while ((start = docBody.findText('{{DocuSign eSignatures}}')) !== null) {
    const startElem = start.getElement().getParent();
    let current = startElem;
    const toRemove = [];

    while (current && current.findText('{{End DocuSign eSignatures}}') === null) {
      toRemove.push(current);
      current = current.getNextSibling();
    }

    if (current) toRemove.push(current); // also remove the end tag

    toRemove.forEach(p => {
      try {
        p.removeFromParent();
      } catch (e) {
        console.warn('⚠️ Could not remove DocuSign section block:', e);
      }
    });

    console.log('✅ DocuSign section removed.');
  }
}



function removeRemainingTags(docBody) {
  console.log('removeRemainingTags → start');
  const pattern = '{{[^}]+}}';
  let match;
  while ((match = docBody.findText(pattern)) !== null) {
    console.log('  removing leftover tag at element:', match.getElement().getText());
    match.getElement().getParent().removeFromParent();
  }
  console.log('removeRemainingTags → done');
}

function buildChecklistDoc(folder, psRequestNumber) {
  console.log('buildChecklistDoc → folder:', folder.getName(), 'psRequestNumber:', psRequestNumber);
  const name = 'SOW_Checklist_' + psRequestNumber;
  const doc = DocumentApp.create(name);
  folder.addFile(DriveApp.getFileById(doc.getId()));
  const body = doc.getBody();

  body.appendParagraph('Purpose of Document:').setBold(true);
  body.appendParagraph('Create a post-generation checklist to help Solution Consultants validate AI-generated SOWs.');
  body.appendParagraph('Draft Checklist:').setBold(true);

  const rows = [
    ['#','Item','Completed (Y/N)','Manual Edits Made'],
    ['1','SOW Delivered by Email to SC','',''],
    ['2','SOW document moved to PS Folder','',''],
    ['3','Title Page Review','',''],
    ['4','Exhibit 1 PLC Scope Validated','',''],
    ['5','Exhibit 2 Tech Requirements','',''],
    ['6','Refresh Table of Contents','',''],
    ['7','Remove “DRAFT” watermark','','']
  ];
  body.appendTable(rows);

  doc.saveAndClose();
  console.log('buildChecklistDoc → created checklist doc URL:', doc.getUrl());
  return doc;
}

function replaceFooterText(doc, inputs) {
  console.log('replaceFooterText → inputs.ps_request_number:', inputs.ps_request_number);
  let footer = doc.getFooter();
  if (!footer) {
    console.log('  no footer found; creating new one');
    footer = doc.addFooter();
  }
  footer.replaceText('{{ps_request_number}}', inputs.ps_request_number);
  console.log('replaceFooterText → done');
}

// === MAIN FUNCTION ===
function createSOW(e) {
  try {
    console.log('⚡ Triggered createSOW, event:', e);

    if (!e || e.changeType !== 'EDIT') {
      console.log('⏭️ Exiting: not an EDIT event.');
      return;
    }

    const incomingData = SpreadsheetApp
      .openById(incomingDataSpreadsheetID)
      .getSheetByName('Incoming Data')
      .getDataRange()
      .getValues();
    const inputs = getInputs(incomingData);
    console.log('Parsed inputs:', inputs);

    // — EARLY EXIT FOR NON-PRO —
    if ((inputs.applicable_suite || '').toUpperCase() !== 'PRO') {
      console.log(`⏭️ Exiting: suite is "${inputs.applicable_suite}", not PRO.`);
      return;
    }
    console.log('✅ Suite is PRO, proceeding.');

    const templateID = getTemplateID(inputs.applicable_suite);
    console.log('Using templateID:', templateID);

    const template     = DriveApp.getFileById(templateID);
    const parentFolder = DriveApp.getFolderById(getTargetFolder(inputs.applicable_suite));
    console.log('Found parent folder:', parentFolder.getName());

    const version = getVersion(parentFolder, inputs.ps_request_number);
    console.log('Determined version number:', version);

    const psRequestNumber = inputs.ps_request_number;
    inputs.ps_request_number += '.' + version;

    const folderName = 'SOW_' + inputs.ps_request_number;
    console.log('Creating folder:', folderName);
    const folder = parentFolder.createFolder(folderName);

    const copyName = 'DRAFT_SOW_' + inputs.ps_request_number;
    console.log('Making copy of template as:', copyName);
    const docCopy = template.makeCopy(copyName, folder);
    const doc     = DocumentApp.openById(docCopy.getId());
    const body    = doc.getBody();

    console.log('🔨 Replacing document text placeholders…');
    replaceDocText(body, inputs);

    console.log('🔨 Removing Supplier Engagement block if hours = 0…');
    removeSupplierEngagementSections(body, inputs);
    console.log('🔨 Removing Reverse Auctions= 0…');
    removeReverseAuctionsSection(body, inputs);
    console.log('🔨 Removing Contract Management = 0…');
    removeContractManagementSection(body, inputs);

    console.log('🔨 Removing Request Management = 0…');
    removeRequestManagementSection(body, inputs);

    console.log('🔨 Removing Procurement Training= 0…');
    removeProcurementTrainingSection(body, inputs);
    console.log('🔨 Removing Hyper Adopt= 0…');
    removeHyperAdoptSection(body, inputs);

    console.log('🔨 Removing Docu Sign= 0…');
    removeDocuSignSection(body, inputs);

    console.log('🔨 Removing inactive PRO use-cases from doc…');
    removePROUseCases(body, inputs);

    console.log('🔨 Removing other suite paragraphs…');
    removeParagraph(body, inputs);

    console.log('🔨 Removing any remaining tags…');
    removeRemainingTags(body);

    console.log('🔨 Replacing footer text…');
    replaceFooterText(doc, inputs);

    doc.saveAndClose();
    console.log('💾 Document saved and closed.');

    console.log('📝 Building checklist doc…');
    const checklistDoc = buildChecklistDoc(folder, inputs.ps_request_number);
    console.log('Checklist doc URL:', checklistDoc.getUrl());

    const email = getEmailAddress(inputs.created_by);
    console.log('Sending email to:', email);
    if (email) {
      MailApp.sendEmail({
        to: email,
        subject: `DRAFT_SOW ${psRequestNumber} Version ${version}`,
        htmlBody: `
          <p>Draft of SOW for PS Request: <a href="${doc.getUrl()}">${inputs.ps_request_number}</a></p>
          <p>Checklist: <a href="${checklistDoc.getUrl()}">View</a></p>`,
        attachments: [doc.getAs('application/pdf')]
      });
      console.log('✉️ Email sent.');
    } else {
      console.log('⚠️ No email address found for creator:', inputs.created_by);
    }

  } catch (err) {
    console.error('❌ Error creating SOW:', err);
  }
}
