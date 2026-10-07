import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class GhuLabelPrintService {

  /**
   * Generates GHU Label HTML.
   * @param serials Array of GHU serial numbers to print.
   * @returns HTML string for the label.
   */
  generateHtml(serials: string[]): string {
    if (!serials || serials.length === 0) {
      return '';
    }
    
    let htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Print GHU Serials</title>
            <style>
                @media print {
                    @page { size: landscape; }
                    body {
                        margin: 0;
                        padding: 0;
                        -webkit-print-color-adjust: exact;
                    }
                    .page-break { page-break-after: always; }
                }
                body {
                    font-family: Arial, sans-serif;
                    margin: 0;
                    padding: 20px;
                    background: #f5f5f5;
                }
                .label-container {
                    width: 6in;
                    height: 4in;
                    border: 1px solid #ddd;
                    padding: 10px 15px;
                    box-sizing: border-box;
                    margin: 0 auto 20px auto;
                    background: #fff;
                    position: relative;
                    display: flex;
                    flex-direction: column;
                }
                .label-top {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 10px;
                }
                .logo-container {
                    width: 100px;
                }
                .logo-img {
                    width: 100%;
                    object-fit: contain;
                }
                .phone-container {
                    flex: 1;
                    text-align: center;
                }
                .phone-number {
                    font-size: 28px;
                    font-weight: 900;
                    color: #b91c1c;
                    letter-spacing: 1px;
                    white-space: nowrap;
                }
                .qr-container {
                    width: 100px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                }
                .qr-code {
                    width: 80px;
                    height: 80px;
                    border: 2px solid #000;
                    padding: 2px;
                }
                .ghu-number {
                    font-weight: bold;
                    font-size: 16px;
                    margin-top: 5px;
                    letter-spacing: 1px;
                }
                .label-details {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                }
                .detail-row {
                    display: flex;
                    font-size: 18px;
                    align-items: flex-end;
                }
                .detail-label {
                    width: 120px;
                    color: #333;
                }
                .detail-value {
                    flex: 1;
                    border-bottom: 2px dotted #999;
                    margin-left: 10px;
                    height: 24px;
                }
            </style>
        </head>
        <body>
    `;

    serials.forEach((serial, index) => {
        htmlContent += `
            <div class="label-container ${index < serials.length - 1 ? 'page-break' : ''}">
                <div class="label-top">
                    <div class="logo-container">
                        <img class="logo-img" src="/images/APML_Logo.jpg" alt="APML Logo" />
                    </div>
                    <div class="phone-container">
                        <div class="phone-number">9 300 300 300</div>
                    </div>
                    <div class="qr-container">
                        <img class="qr-code" src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${serial}" />
                        <div class="ghu-number">${serial}</div>
                    </div>
                </div>
                <div class="label-details">
                    <div class="detail-row"><span class="detail-label">Name</span><span class="detail-value"></span></div>
                    <div class="detail-row"><span class="detail-label">GC No.</span><span class="detail-value"></span></div>
                    <div class="detail-row"><span class="detail-label">From</span><span class="detail-value"></span></div>
                    <div class="detail-row"><span class="detail-label">To</span><span class="detail-value"></span></div>
                    <div class="detail-row"><span class="detail-label">Article Name</span><span class="detail-value"></span></div>
                    <div class="detail-row"><span class="detail-label">Packet No.</span><span class="detail-value"></span></div>
                </div>
            </div>
        `;
    });

    htmlContent += `
        </body>
        </html>
    `;

    return htmlContent;
  }
}
