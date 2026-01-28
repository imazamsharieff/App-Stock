import PDFDocument from 'pdfkit';
import { toWords } from 'number-to-words';

interface POData {
    poNumber: string;
    poDate: Date;
    validUntil: Date;
    company: {
        name: string;
        code: string;
        address?: string;
        city?: string;
        state?: string;
        pincode?: string;
        gstNumber?: string;
        phone?: string;
        email?: string;
    };
    vendor: {
        name: string;
        address?: string;
        gstNumber?: string;
        contactNumber?: string;
    };
    items: Array<{
        slNo: number;
        productName: string;
        unitPrice: number;
        quantity: number;
        gstPercent: number;
        lineAmount: number;
    }>;
    grossTotal: number;
    gstTotal: number;
    netPayable: number;
    termsAndConditions?: string;
}

export class PDFService {
    private doc: PDFKit.PDFDocument;
    private pageWidth: number;
    private pageHeight: number;
    private margin: number;

    constructor() {
        this.doc = new PDFDocument({ size: 'A4', margin: 50 });
        this.pageWidth = 595.28; // A4 width in points
        this.pageHeight = 841.89; // A4 height in points
        this.margin = 50;
    }

    async generatePurchaseOrderPDF(data: POData): Promise<Buffer> {
        return new Promise((resolve, reject) => {
            const buffers: Buffer[] = [];

            this.doc.on('data', buffers.push.bind(buffers));
            this.doc.on('end', () => {
                const pdfBuffer = Buffer.concat(buffers);
                resolve(pdfBuffer);
            });
            this.doc.on('error', reject);

            try {
                this.buildPDF(data);
                this.doc.end();
            } catch (error) {
                reject(error);
            }
        });
    }

    private buildPDF(data: POData) {
        // Header
        this.addHeader(data.company);

        // Title
        this.doc.moveDown(1);
        this.doc
            .fontSize(20)
            .font('Helvetica-Bold')
            .text('PURCHASE ORDER', { align: 'center' });

        this.doc.moveDown(1);

        // Vendor and PO Details Block
        this.addDetailsBlock(data);

        this.doc.moveDown(1);

        // Line Items Table
        this.addLineItemsTable(data.items);

        this.doc.moveDown(1);

        // Totals Section
        this.addTotalsSection(data);

        this.doc.moveDown(1);

        // Amount in Words
        this.addAmountInWords(data.netPayable);

        this.doc.moveDown(2);

        // Terms & Conditions
        if (data.termsAndConditions) {
            this.addTermsAndConditions(data.termsAndConditions);
        }

        // Footer
        this.addFooter();
    }

    private addHeader(company: POData['company']) {
        const startY = this.doc.y;

        // Company Name (Center, Bold, Large)
        this.doc
            .fontSize(18)
            .font('Helvetica-Bold')
            .text(company.name, this.margin, startY, {
                align: 'center',
                width: this.pageWidth - 2 * this.margin,
            });

        this.doc.moveDown(0.5);

        // Company Details (Right aligned)
        const detailsX = this.pageWidth - this.margin - 200;
        let currentY = this.doc.y;

        this.doc.fontSize(9).font('Helvetica');

        if (company.address) {
            this.doc.text(company.address, detailsX, currentY, { width: 200, align: 'right' });
            currentY = this.doc.y;
        }

        if (company.city && company.state && company.pincode) {
            this.doc.text(
                `${company.city}, ${company.state} - ${company.pincode}`,
                detailsX,
                currentY,
                { width: 200, align: 'right' }
            );
            currentY = this.doc.y;
        }

        if (company.gstNumber) {
            this.doc.text(`GST: ${company.gstNumber}`, detailsX, currentY, {
                width: 200,
                align: 'right',
            });
            currentY = this.doc.y;
        }

        if (company.phone) {
            this.doc.text(`Phone: ${company.phone}`, detailsX, currentY, {
                width: 200,
                align: 'right',
            });
            currentY = this.doc.y;
        }

        if (company.email) {
            this.doc.text(`Email: ${company.email}`, detailsX, currentY, {
                width: 200,
                align: 'right',
            });
        }

        this.doc.moveDown(1);

        // Horizontal line
        this.doc
            .strokeColor('#333333')
            .lineWidth(1)
            .moveTo(this.margin, this.doc.y)
            .lineTo(this.pageWidth - this.margin, this.doc.y)
            .stroke();

        this.doc.moveDown(0.5);
    }

    private addDetailsBlock(data: POData) {
        const startY = this.doc.y;
        const leftColX = this.margin;
        const rightColX = this.pageWidth / 2 + 20;

        // Vendor Details (Left)
        this.doc.fontSize(10).font('Helvetica-Bold').text('Vendor Details:', leftColX, startY);

        this.doc.moveDown(0.3);
        this.doc.font('Helvetica').fontSize(9);

        let leftY = this.doc.y;
        this.doc.text(data.vendor.name, leftColX, leftY);
        leftY = this.doc.y;

        if (data.vendor.address) {
            this.doc.text(data.vendor.address, leftColX, leftY, { width: 200 });
            leftY = this.doc.y;
        }

        if (data.vendor.gstNumber) {
            this.doc.text(`GST: ${data.vendor.gstNumber}`, leftColX, leftY);
            leftY = this.doc.y;
        }

        // PO Details (Right)
        this.doc.fontSize(10).font('Helvetica-Bold').text('PO Details:', rightColX, startY);

        this.doc.moveDown(0.3);
        this.doc.font('Helvetica').fontSize(9);

        let rightY = this.doc.y;
        this.doc.text(`PO Number: ${data.poNumber}`, rightColX, rightY);
        rightY += 15;

        this.doc.text(
            `PO Date: ${this.formatDate(data.poDate)}`,
            rightColX,
            rightY
        );
        rightY += 15;

        this.doc.text(
            `Valid Until: ${this.formatDate(data.validUntil)}`,
            rightColX,
            rightY
        );
        rightY += 15;

        if (data.vendor.contactNumber) {
            this.doc.text(`Phone: ${data.vendor.contactNumber}`, rightColX, rightY);
        }

        // Move to the lower of the two columns
        this.doc.y = Math.max(leftY, rightY) + 10;

        // Horizontal line
        this.doc
            .strokeColor('#333333')
            .lineWidth(0.5)
            .moveTo(this.margin, this.doc.y)
            .lineTo(this.pageWidth - this.margin, this.doc.y)
            .stroke();

        this.doc.moveDown(0.5);
    }

    private addLineItemsTable(items: POData['items']) {
        const tableTop = this.doc.y;
        const tableLeft = this.margin;
        const tableWidth = this.pageWidth - 2 * this.margin;

        // Column widths
        const colWidths = {
            slNo: 40,
            product: 200,
            unitPrice: 70,
            qty: 50,
            gst: 50,
            lineAmount: 85,
        };

        // Table Header
        this.doc.fontSize(9).font('Helvetica-Bold');

        let currentX = tableLeft;
        const headerY = tableTop;

        // Draw header background
        this.doc
            .rect(tableLeft, headerY, tableWidth, 20)
            .fillAndStroke('#f0f0f0', '#333333');

        // Header text
        this.doc.fillColor('#000000');
        this.doc.text('SL No', currentX + 5, headerY + 6, { width: colWidths.slNo });
        currentX += colWidths.slNo;

        this.doc.text('Product Details', currentX + 5, headerY + 6, { width: colWidths.product });
        currentX += colWidths.product;

        this.doc.text('Unit Price', currentX + 5, headerY + 6, { width: colWidths.unitPrice });
        currentX += colWidths.unitPrice;

        this.doc.text('Qty', currentX + 5, headerY + 6, { width: colWidths.qty });
        currentX += colWidths.qty;

        this.doc.text('GST %', currentX + 5, headerY + 6, { width: colWidths.gst });
        currentX += colWidths.gst;

        this.doc.text('Line Amount', currentX + 5, headerY + 6, {
            width: colWidths.lineAmount,
            align: 'right',
        });

        // Table Rows
        this.doc.font('Helvetica').fontSize(9);
        let rowY = headerY + 20;

        items.forEach((item, index) => {
            currentX = tableLeft;

            // Draw row border
            this.doc
                .rect(tableLeft, rowY, tableWidth, 25)
                .stroke('#cccccc');

            // Row data
            this.doc.text(item.slNo.toString(), currentX + 5, rowY + 8, {
                width: colWidths.slNo,
            });
            currentX += colWidths.slNo;

            this.doc.text(item.productName, currentX + 5, rowY + 8, {
                width: colWidths.product,
            });
            currentX += colWidths.product;

            this.doc.text(`₹${item.unitPrice.toFixed(2)}`, currentX + 5, rowY + 8, {
                width: colWidths.unitPrice,
                align: 'right',
            });
            currentX += colWidths.unitPrice;

            this.doc.text(item.quantity.toString(), currentX + 5, rowY + 8, {
                width: colWidths.qty,
                align: 'center',
            });
            currentX += colWidths.qty;

            this.doc.text(`${item.gstPercent}%`, currentX + 5, rowY + 8, {
                width: colWidths.gst,
                align: 'center',
            });
            currentX += colWidths.gst;

            this.doc.text(`₹${item.lineAmount.toFixed(2)}`, currentX + 5, rowY + 8, {
                width: colWidths.lineAmount - 10,
                align: 'right',
            });

            rowY += 25;
        });

        this.doc.y = rowY + 5;
    }

    private addTotalsSection(data: POData) {
        const rightX = this.pageWidth - this.margin - 150;
        const startY = this.doc.y;

        this.doc.fontSize(9).font('Helvetica');

        // Gross Total
        this.doc.text('Gross Total:', rightX, startY);
        this.doc.text(`₹${data.grossTotal.toFixed(2)}`, rightX + 80, startY, {
            align: 'right',
            width: 70,
        });

        // GST
        this.doc.text('GST:', rightX, startY + 15);
        this.doc.text(`₹${data.gstTotal.toFixed(2)}`, rightX + 80, startY + 15, {
            align: 'right',
            width: 70,
        });

        // Line
        this.doc
            .strokeColor('#333333')
            .lineWidth(0.5)
            .moveTo(rightX, startY + 30)
            .lineTo(this.pageWidth - this.margin, startY + 30)
            .stroke();

        // Net Payable
        this.doc.fontSize(10).font('Helvetica-Bold');
        this.doc.text('Net Payable:', rightX, startY + 35);
        this.doc.text(`₹${data.netPayable.toFixed(2)}`, rightX + 80, startY + 35, {
            align: 'right',
            width: 70,
        });

        this.doc.y = startY + 55;
    }

    private addAmountInWords(amount: number) {
        const words = this.convertAmountToWords(amount);

        this.doc.fontSize(9).font('Helvetica-Bold');
        this.doc.text('Amount in Words:', this.margin, this.doc.y);

        this.doc.font('Helvetica');
        this.doc.text(words, this.margin, this.doc.y, {
            width: this.pageWidth - 2 * this.margin,
        });
    }

    private addTermsAndConditions(terms: string) {
        this.doc.fontSize(10).font('Helvetica-Bold');
        this.doc.text('Terms & Conditions:', this.margin, this.doc.y);

        this.doc.moveDown(0.3);
        this.doc.fontSize(8).font('Helvetica');

        const termsLines = terms.split('\n');
        termsLines.forEach((line) => {
            this.doc.text(line, this.margin, this.doc.y, {
                width: this.pageWidth - 2 * this.margin,
            });
        });
    }

    private addFooter() {
        const footerY = this.pageHeight - this.margin - 30;

        this.doc.fontSize(9).font('Helvetica');
        this.doc.text(
            'Authorized Signatory',
            this.pageWidth - this.margin - 120,
            footerY,
            {
                width: 120,
                align: 'right',
            }
        );

        // Line for signature
        this.doc
            .strokeColor('#333333')
            .lineWidth(0.5)
            .moveTo(this.pageWidth - this.margin - 120, footerY - 5)
            .lineTo(this.pageWidth - this.margin, footerY - 5)
            .stroke();
    }

    private formatDate(date: Date): string {
        const d = new Date(date);
        const day = String(d.getDate()).padStart(2, '0');
        const month = d.toLocaleString('en-US', { month: 'short' });
        const year = d.getFullYear();
        return `${day}-${month}-${year}`;
    }

    private convertAmountToWords(amount: number): string {
        const rupees = Math.floor(amount);
        const paise = Math.round((amount - rupees) * 100);

        let words = toWords(rupees)
            .split(' ')
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');

        words += ' Rupees';

        if (paise > 0) {
            const paiseWords = toWords(paise)
                .split(' ')
                .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                .join(' ');
            words += ` and ${paiseWords} Paise`;
        }

        words += ' Only';

        return words;
    }
}
