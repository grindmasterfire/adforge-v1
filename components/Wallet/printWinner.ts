import { InboxItem } from '../../types';

export const printWinnerPlaque = (item: InboxItem, permanentHash: string) => {
  const floorWon = Math.floor(item.amount_won || 0);
  const usdEquivalent = (floorWon * 0.01).toFixed(2);

  const formatDateHelper = (timestamp: any): string => {
    if (!timestamp) return 'UNKNOWN';
    if (typeof timestamp === 'number') {
      return new Date(timestamp).toLocaleString();
    }
    if (typeof timestamp.toMillis === 'function') {
      return new Date(timestamp.toMillis()).toLocaleString();
    }
    if (timestamp instanceof Date) {
      return timestamp.toLocaleString();
    }
    if (timestamp.seconds) {
      return new Date(timestamp.seconds * 1000).toLocaleString();
    }
    return 'UNKNOWN';
  };

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Winner Plaque</title>
      <style>
        body {
          font-family: monospace;
          background: white;
          color: black;
          margin: 0;
          padding: 40px 20px;
          line-height: 1.8;
        }
        .plaque {
          max-width: 600px;
          margin: 0 auto;
          border: 8px solid black;
          padding: 32px; /* Reduced from 40px for one-page fit */
          text-align: center;
          background: linear-gradient(135deg, #f5f5f5 0%, white 100%);
        }
        h1 {
          font-size: 48px;
          margin: 0 0 30px 0;
          letter-spacing: 2px;
          font-weight: bold;
        }
        .headline {
          font-size: 24px; /* Reduced from 32px for page height */
          font-weight: bold;
          margin: 16px 0; /* Reduced from 30px for one-page fit */
          color: #000;
          text-transform: uppercase;
          letter-spacing: 1px;
        }
        .divider {
          border-top: 3px solid black;
          border-bottom: 1px solid black;
          margin: 20px 0;
          padding: 15px 0;
        }
        .field {
          margin: 12px 0; /* Reduced from 20px for compact layout */
        }
        .label {
          font-size: 12px;
          font-weight: bold;
          text-transform: uppercase;
          letter-spacing: 1px;
          color: #666;
        }
        .value {
          font-size: 18px;
          font-weight: bold;
          margin-top: 5px;
          color: black;
          word-break: break-all;
        }
        .amount {
          font-size: 28px;
          font-weight: bold;
          color: black;
          margin: 10px 0;
        }
        .usd {
          font-size: 14px;
          color: #666;
        }
        .footer {
          font-size: 11px;
          margin-top: 16px; /* Reduced from 40px to prevent page 2 overflow */
          color: #999;
          border-top: 1px solid #ccc;
          padding-top: 12px; /* Reduced from 20px for consistent spacing */
        }
      </style>
    </head>
    <body>
      <div class="plaque">
        <div class="headline">YOU WON</div>

        <div class="divider"></div>

        <div class="field">
          <div class="label">Drum</div>
          <div class="value">${item.name || 'UNKNOWN DRUM'}</div>
        </div>

        <div class="field">
          <div class="label">Amount Won</div>
          <div class="amount">${floorWon.toLocaleString()} COINS</div>
          <div class="usd">≈ $${usdEquivalent} USD</div>
        </div>

        <div class="field">
          <div class="label">Winning Ticket Serial</div>
          <div class="value">${item.serial || 'N/A'}</div>
        </div>

        <div class="field">
          <div class="label">Owner</div>
          <div class="value">${permanentHash}</div>
        </div>

        <div class="field">
          <div class="label">Forensic Proof</div>
          <div class="value">${item.drum_hash || 'VERIFICATION_PENDING'}</div>
        </div>

        <div class="field">
          <div class="label">Date Won</div>
          <div class="value">${formatDateHelper(item.created_at)}</div>
        </div>

        <div class="divider"></div>

        {/* Footer text removed to prevent page 2 overflow — divider retained for visual separation */}
      </div>
    </body>
    </html>
  `;

  const printWindow = window.open('', '', 'height=900,width=700');
  if (printWindow) {
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.print();
  }
};
