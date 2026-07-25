const fs = require('fs');

const studentFile = 'e:\\KGF\\KGF_HM_Student\\src\\components\\fees\\FeesStatus.jsx';
const parentFile = 'e:\\KGF\\KGF_HM_Parent\\src\\components\\Makepayments\\Makepayments.jsx';

let studentContent = fs.readFileSync(studentFile, 'utf8');
const parentContent = fs.readFileSync(parentFile, 'utf8');

const startStr = '{viewData && (() => {';
const modalStart = parentContent.indexOf(startStr);

if (modalStart !== -1) {
    const endStr = '      })()}';
    let modalEnd = parentContent.indexOf(endStr, modalStart);
    
    if (modalEnd === -1) {
        console.error("Could not find the end of the modal block in Makepayments.jsx");
        process.exit(1);
    }
    
    let modalBlock = parentContent.substring(modalStart, modalEnd + endStr.length) + '\n';
    modalBlock = modalBlock.replace(/selectedInvoice\.id/g, '(selectedInvoice.id || selectedInvoice._id)');
    
    const mainIdx = studentContent.lastIndexOf('</main>');
    if (mainIdx !== -1) {
        studentContent = studentContent.substring(0, mainIdx) + '      ' + modalBlock + '    ' + studentContent.substring(mainIdx);
        fs.writeFileSync(studentFile, studentContent);
        console.log('Modal injected successfully and properly!');
    } else {
        console.log('Could not find </main> in FeesStatus.jsx');
    }
} else {
    console.log('Could not find {viewData && (() => { in parent file');
}
