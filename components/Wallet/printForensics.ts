import { AcolyteTransaction } from '../../types';

interface RaffleTicket {
  id: string;
  drumId: string;
  event: string;
}

export const TYPE_LABELS: Record<string, string> = {
  RAFFLE_JOIN: 'Raffle Entry',
  RAFFLE_SEED: 'Raffle Seeded',
  SETTLEMENT: 'Coins Banked',
  PAYOUT: 'Cashout',
  SYSTEM: 'Platform Credit',
  OFFERWALL: 'Offer Completed',
  BREADLOOP: 'Breadloop Session',
  ADGEM_OFFERWALL: 'Offer Completed',
  BREADLOOP_WIN: 'Breadloop Win',
  RAFFLE_WIN: 'Raffle Win',
  SETTLEMENT_BONUS: 'Multiplier Bonus',
  REFERRAL_BOUNTY: 'Referral Bounty',
  AMOE_TICKET: 'Free Breadloop Ticket',
};

export const printRaffleTickets = (raffleTickets: RaffleTicket[], permanentHash: string) => {
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Raffle Tickets</title>
      <style>
        body {
          font-family: monospace;
          background: white;
          color: black;
          margin: 20px;
          line-height: 1.6;
        }
        .ticket {
          border: 2px solid black;
          padding: 12px;
          margin-bottom: 16px;
          page-break-inside: avoid;
        }
        .ticket-header {
          font-weight: bold;
          margin-bottom: 8px;
        }
        .ticket-row {
          display: flex;
          gap: 12px;
          margin-bottom: 4px;
          font-size: 14px;
        }
        .ticket-label {
          font-weight: bold;
          min-width: 60px;
        }
        h2 {
          font-size: 18px;
          margin-bottom: 20px;
          border-bottom: 2px solid black;
          padding-bottom: 10px;
        }
      </style>
    </head>
    <body>
      <h2>Active Raffle Tickets</h2>
      <div>
        ${raffleTickets.map(t => `
          <div class="ticket">
            <div class="ticket-header">DRUM: ${t.drumId}</div>
            <div class="ticket-row">
              <span class="ticket-label">TICKET:</span>
              <span>${t.id}</span>
            </div>
            <div class="ticket-row">
              <span class="ticket-label">EVENT:</span>
              <span>${t.event} | OWNER: ${permanentHash}</span>
            </div>
          </div>
        `).join('')}
      </div>
    </body>
    </html>
  `;

  const printWindow = window.open('', '', 'height=800,width=900');
  if (printWindow) {
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.print();
  }
};

export const printFinancialStatement = (transactions: AcolyteTransaction[]) => {
  const totalEarned = transactions.filter(t => t.delta > 0).reduce((sum, t) => sum + t.delta, 0);
  const totalSpent = Math.abs(transactions.filter(t => t.delta < 0).reduce((sum, t) => sum + t.delta, 0));
  const netBalance = transactions.reduce((sum, t) => sum + t.delta, 0);

  const formatTimestamp = (ts: any): string => {
    if (!ts) return "";
    try {
      let date: Date;
      if (typeof ts.toDate === 'function') {
        date = ts.toDate();
      } else if (ts instanceof Date) {
        date = ts;
      } else if (ts.seconds) {
        date = new Date(ts.seconds * 1000);
      } else {
        date = new Date(ts);
      }
      if (isNaN(date.getTime())) return "";
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const m = months[date.getMonth()];
      const d = String(date.getDate()).padStart(2, '0');
      const y = date.getFullYear();
      const hh = String(date.getHours()).padStart(2, '0');
      const mm = String(date.getMinutes()).padStart(2, '0');
      return `${m} ${d}, ${y} ${hh}:${mm}`;
    } catch {
      return "";
    }
  };

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Income Statement</title>
      <style>
        body {
          font-family: monospace;
          background: white;
          color: black;
          margin: 20px;
          line-height: 1.6;
        }
        h2 {
          font-size: 18px;
          margin-bottom: 20px;
          border-bottom: 2px solid black;
          padding-bottom: 10px;
        }
        .statement-header {
          margin-bottom: 30px;
          border: 2px solid black;
          padding: 12px;
        }
        .statement-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 8px;
          font-weight: bold;
        }
        .statement-label {
          min-width: 120px;
        }
        .statement-amount {
          text-align: right;
          min-width: 80px;
        }
        .divider {
          border-top: 1px solid black;
          margin: 12px 0;
        }
        .transaction-table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 20px;
        }
        .transaction-table th {
          text-align: left;
          border-bottom: 2px solid black;
          padding: 8px;
          font-weight: bold;
        }
        .transaction-table td {
          padding: 8px;
          border-bottom: 1px solid #ccc;
        }
        .amount-positive { color: green; }
        .amount-negative { color: red; }
      </style>
    </head>
    <body>
      <h2>Income Statement</h2>
      <div class="statement-header">
        <div class="statement-row">
          <span class="statement-label">Total Earned:</span>
          <span class="statement-amount">${totalEarned.toLocaleString()} coins</span>
        </div>
        <div class="statement-row">
          <span class="statement-label">Total Spent:</span>
          <span class="statement-amount">${totalSpent.toLocaleString()} coins</span>
        </div>
        <div class="divider"></div>
        <div class="statement-row">
          <span class="statement-label">Net Balance:</span>
          <span class="statement-amount">${netBalance.toLocaleString()} coins</span>
        </div>
      </div>

      <h2>Transaction History</h2>
      <table class="transaction-table">
        <thead>
          <tr>
            <th>Type</th>
            <th>Serial</th>
            <th>Date</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          ${transactions.map(t => `
            <tr>
              <td>${TYPE_LABELS[t.type] ?? t.type}</td>
              <td>${t.id.slice(0, 12).toUpperCase()}</td>
              <td>${formatTimestamp(t.timestamp)}</td>
              <td class="${t.delta >= 0 ? 'amount-positive' : 'amount-negative'}">
                ${t.delta >= 0 ? '+' : ''}${t.delta.toLocaleString()} coins
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </body>
    </html>
  `;

  const printWindow = window.open('', '', 'height=800,width=900');
  if (printWindow) {
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.print();
  }
};
