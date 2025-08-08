const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const logger = require('./logger');

const generateInvoicePDF = (invoice, client, user, outputPath) => {
  return new Promise((resolve, reject) => {
    try {
      // Ensure the directory exists
      const dir = path.dirname(outputPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      const doc = new PDFDocument();
      const writeStream = fs.createWriteStream(outputPath);

      doc.pipe(writeStream);

      // Handle stream errors
      writeStream.on('error', (error) => {
        logger.error('PDF write stream error:', error);
        reject(error);
      });

      // Handle PDF generation completion
      writeStream.on('finish', () => {
        logger.info(`PDF generated successfully: ${outputPath}`);
        resolve(outputPath);
      });

      // PDF content
      doc.fontSize(20).text('Invoice', { align: 'center' });
      doc.moveDown();

      doc.fontSize(12).text(`Freelancer: ${user.fullName || user.name || 'N/A'}`);
      doc.text(`Client: ${client.fullName || client.name || 'N/A'}`);
      doc.text(`Due Date: ${new Date(invoice.dueDate).toLocaleDateString()}`);
      doc.text(`Status: ${invoice.status}`);
      doc.moveDown();

      doc.text('Items:', { underline: true });
      if (invoice.items && invoice.items.length > 0) {
        invoice.items.forEach((item, idx) => {
          doc.text(`${idx + 1}. ${item.description || 'N/A'} - ${item.quantity || 0} x $${item.price || 0}`);
        });
      } else {
        doc.text('No items listed');
      }

      doc.moveDown();
      doc.text(`Total: $${invoice.total || 0}`, { bold: true });

      doc.end();
    } catch (error) {
      logger.error('PDF generation error:', error);
      reject(error);
    }
  });
};

module.exports = generateInvoicePDF;
