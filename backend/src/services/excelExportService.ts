import ExcelJS from 'exceljs';
import { Registration } from '../models/types';

export async function buildRegistrationsExcelBuffer(
  registrations: Registration[]
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'BPL Season 10 Registration System';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('BPL Season 10 Registrations', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  sheet.columns = [
    { header: 'Registration No.', key: 'registration_no', width: 18 },
    { header: 'Owner Name', key: 'owner_name', width: 28 },
    { header: 'Mobile', key: 'mobile', width: 17 },
    { header: 'Gender', key: 'gender', width: 12 },
    { header: 'Selected Team', key: 'team_name', width: 24 },
    { header: 'Co-owner / Authorized Player', key: 'co_owner_name', width: 28 },
    { header: 'Feedback', key: 'feedback', width: 36 },
    { header: 'Status', key: 'status', width: 14 },
    { header: 'Final Bid (INR)', key: 'final_bid_amount', width: 16 },
    { header: 'Payment Received', key: 'payment_received', width: 17 },
    { header: 'Submission Date', key: 'submitted_at', width: 22 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFDE047' }, size: 11 };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0F274A' },
  };
  headerRow.alignment = { vertical: 'middle', horizontal: 'left' };
  headerRow.height = 24;

  for (const reg of registrations) {
    const row = sheet.addRow({
      registration_no: reg.registration_no,
      owner_name: reg.owner_name,
      mobile: reg.mobile,
      gender: reg.gender === 'male' ? 'पुरुष (Male)' : 'स्त्री (Female)',
      team_name: reg.team_name,
      co_owner_name: reg.co_owner_name || '—',
      feedback: reg.feedback || '—',
      status: reg.status.toUpperCase(),
      final_bid_amount:
        reg.final_bid_amount !== null && reg.final_bid_amount !== undefined
          ? Number(reg.final_bid_amount)
          : '',
      payment_received: reg.payment_received ? 'Yes' : 'No',
      submitted_at: new Date(reg.submitted_at),
    });

    row.getCell('submitted_at').numFmt = 'dd/mm/yyyy hh:mm';
    if (reg.final_bid_amount !== null && reg.final_bid_amount !== undefined) {
      row.getCell('final_bid_amount').numFmt = '₹#,##0';
    }
    row.alignment = { vertical: 'middle', wrapText: true };
  }

  sheet.autoFilter = {
    from: 'A1',
    to: `K${Math.max(registrations.length + 1, 1)}`,
  };

  sheet.eachRow((row) => {
    row.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
    });
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
