'use client';
import React, { useState, useEffect } from 'react';
import api from '@/lib/api';
import toast, { Toaster } from 'react-hot-toast';
import { Download, Eye, X } from 'lucide-react';

export default function MakePaymentsPage({ onPayNowClick }) {
  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState(null);
  
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [studentInfo, setStudentInfo] = useState({});
  const [historySearch, setHistorySearch] = useState('');
  const [historyFilter, setHistoryFilter] = useState('All');
  const [historyPage, setHistoryPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    fetchPendingInvoices();
  }, []);

  const fetchPendingInvoices = async () => {
    try {
      setLoading(true);
      const response = await api.get('/feeStatus');
      const allInvoices = response.data.fees || [];

      // Store student info
      setStudentInfo({
        name: response.data.studentName || '',
        studentId: response.data.studentId || '',
        roomNo: response.data.roomNo || '',
      });

      const pendingInvoices = allInvoices.filter(inv => {
        if (!inv.status) return false;
        const s = inv.status.toLowerCase();
        return s === 'pending' || s === 'overdue' || s === 'unpaid' || s === 'pending_verification';
      });

      setFees(pendingInvoices.map(inv => ({
        ...inv,
        id: inv._id,
        type: inv.feeType,
        dueDate: inv.dueDate ? new Date(inv.dueDate).toLocaleDateString('en-GB') : 'N/A',
      })));

      const historyInvoices = allInvoices.filter(inv => {
        if (!inv.status) return false;
        return inv.status.toLowerCase() === 'paid';
      });
      setPaymentHistory(historyInvoices);

    } catch (err) {
      console.error('Error fetching pending invoices:', err);
      toast.error('Failed to load pending payments');
    } finally {
      setLoading(false);
    }
  };

  // ── Invoice Print Window (same as Admin & Parent) ───────────────────────────
  const openInvoice = (row, action = 'view') => {
    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (!printWindow) {
      alert('Popup blocked. Please allow popups for this site.');
      return;
    }

    const inv = row;
    const paidAmount = inv.status === 'paid' || inv.status === 'Paid'
      ? (inv.paidAmount > 0 ? inv.paidAmount : inv.amount)
      : (inv.paidAmount || 0);
    const remaining = Math.max(0, (inv.amount || 0) - paidAmount);

    let statusClass = 'status-unpaid';
    let statusText = 'UNPAID';
    if (inv.status === 'paid' || inv.status === 'Paid') {
      statusClass = 'status-paid'; statusText = 'PAID';
    } else if (inv.status === 'overdue') {
      statusClass = 'status-overdue'; statusText = 'OVERDUE';
    } else if (inv.status === 'pending_verification') {
      statusClass = 'status-partial'; statusText = 'PENDING VERIFICATION';
    } else if (paidAmount > 0 && remaining > 0) {
      statusClass = 'status-partial'; statusText = 'PARTIAL';
    }

    const itemsToRender = inv.items && inv.items.length > 0
      ? inv.items
      : [{ invoiceType: inv.invoiceType || inv.feeType || 'Hostel Fee', amount: inv.amount }];

    const itemsHtml = itemsToRender.map(item => {
      const categoryName = (item.categoryName || item.invoiceType || 'Item').replace(/_/g, ' ');
      let itemDescHtml = '';
      if (item.categoryName === 'security_deposit' || item.invoiceType === 'security_deposit') {
        itemDescHtml = '<p class="desc" style="font-size:9px; color:#64748B; margin:4px 0 0 0; line-height:1.2;">One-time refundable security deposit based on admission criteria.</p>';
      } else if (item.categoryName === 'hostel_fee' || item.invoiceType === 'hostel_fee' || categoryName.toLowerCase().includes('hostel')) {
        let monthBreakdown = '';
        let numMonths = 1;
        if (row.billingCycleStart && row.billingCycleEnd) {
          const s = new Date(row.billingCycleStart);
          const e = new Date(row.billingCycleEnd);
          numMonths = Math.max(1, Math.round((e - s) / (1000 * 60 * 60 * 24 * 30.44)));
        } else if (row.billingCycleStart) {
          numMonths = 3;
        }
        if (row.billingCycleStart) {
          const months = [];
          for (let i = 0; i < numMonths; i++) {
            const start = new Date(row.billingCycleStart);
            start.setMonth(start.getMonth() + i);
            const end = new Date(start);
            end.setMonth(end.getMonth() + 1);
            end.setDate(end.getDate() - 1);
            const fmt = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
            months.push(
              `<div style="display:flex;justify-content:space-between;margin-top:4px;">
                 <span style="font-size:8.5px;font-weight:500;">• ${fmt(start)} - ${fmt(end)}</span>
                 <span style="font-size:8.5px;font-weight:500;">Rs. ${Math.round(item.amount / numMonths).toLocaleString("en-IN")}</span>
               </div>`
            );
          }
          monthBreakdown = `<div style="margin-top:8px;padding-top:4px;border-top:1px solid rgba(168,176,150,0.2);">${months.join('')}</div>`;
        }
        const defaultDesc = `${numMonths === 3 ? "Quarterly" : (numMonths === 1 ? "Monthly" : "Custom")} hostel fee allocation.`;
        itemDescHtml = `
          <div class="desc" style="width:100%; font-size:9px; color:#64748B; margin:4px 0 0 0; line-height:1.2;">
            <p style="margin:0;">${item.description || defaultDesc}</p>
            ${monthBreakdown}
          </div>
        `;
      } else if (item.categoryName === 'mess_fee' || item.invoiceType === 'mess_fee') {
        itemDescHtml = '<p class="desc" style="font-size:9px; color:#64748B; margin:4px 0 0 0; line-height:1.2;">Standard monthly mess and dining charges.</p>';
      } else if (item.categoryName === 'maintenance_fee' || item.invoiceType === 'maintenance_fee') {
        itemDescHtml = '<p class="desc" style="font-size:9px; color:#64748B; margin:4px 0 0 0; line-height:1.2;">Periodic maintenance and facility usage charges.</p>';
      } else {
        itemDescHtml = '<p class="desc" style="font-size:9px; color:#64748B; margin:4px 0 0 0; line-height:1.2;">Standard fee charge.</p>';
      }

      return `
        <div style="margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <div style="flex:1;">
              <p style="font-size:13px; font-weight:700; color:#1E293B; margin:0; text-transform:capitalize;">${categoryName}</p>
              ${itemDescHtml}
            </div>
            <p style="font-size:13px; font-weight:700; color:#1E293B; margin:0; white-space:nowrap; padding-left:16px;">Rs. ${Number(item.amount || inv.amount || 0).toLocaleString('en-IN')}</p>
          </div>
        </div>
      `;
    }).join('');

    const baseUrl = (process.env.NEXT_PUBLIC_PROD_API_URL || 'http://localhost:5000').replace(/\/$/, '');
    const screenshotUrl = inv.parentScreenshot
      ? (inv.parentScreenshot.startsWith('http') ? inv.parentScreenshot : `${baseUrl}/${inv.parentScreenshot.replace(/^\/+/, '')}`)
      : null;

    const screenshotHtml = (inv.paymentMethod === 'online' && screenshotUrl) ? `
      <div style="margin-top:16px; border-top:1px dashed rgba(168,176,150,0.5); padding-top:12px;">
        <p style="font-size:9px; font-weight:700; color:#64748B; text-transform:uppercase; margin:0 0 8px 0;">Payment Receipt</p>
        <a href="${screenshotUrl}" target="_blank">
          <img src="${screenshotUrl}" alt="Payment Screenshot" style="max-width:200px; max-height:150px; object-fit:contain; border:1px solid #E5E7EB; border-radius:4px;" />
        </a>
      </div>
    ` : '';

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <title>Invoice - ${studentInfo.name || 'Student'}</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: Arial, sans-serif; background: #fff; color: #1A1F16; font-size: 14px; }
          .container { width: 100%; max-width: 520px; margin: 40px auto; background: #fff; border: 1px solid #E5E7EB; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
          .header { background-color: #a8b096; padding: 16px; display: flex; align-items: center; justify-content: space-between; height: 100px; }
          .logo-box { background: #fff; padding: 4px; height: 64px; width: 64px; display: flex; align-items: center; justify-content: center; }
          .logo-box img { max-height: 100%; max-width: 100%; }
          .header-text { text-align: center; flex: 1; padding: 0 8px; }
          .header-text h2 { font-size: 18px; font-weight: 900; color: #1A1F16; margin: 0; line-height: 1.1; }
          .header-text p.org { font-size: 12px; font-weight: 600; color: #3E4B28; margin: 0; }
          .header-text p.doc { font-size: 10px; font-style: italic; font-weight: 600; color: #333; margin: 2px 0 0 0; }
          .header-text p.addr { font-size: 8px; color: #333; margin: 0; }
          .content { padding: 0 20px 20px 20px; background: #fff; }
          .status-badge-container { display: flex; justify-content: center; margin-top: -12px; margin-bottom: 20px; position: relative; z-index: 10; }
          .status-badge { padding: 4px 24px; border-radius: 2px; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #fff; letter-spacing: 0.05em; }
          .status-paid { background: #10B981; }
          .status-unpaid { background: #EF4444; }
          .status-overdue { background: #DC2626; }
          .status-partial { background: #F59E0B; }
          .details-box { border: 1px solid rgba(168,176,150,0.5); border-radius: 2px; padding: 12px; margin-bottom: 16px; }
          .billed-to { border-bottom: 1px solid rgba(168,176,150,0.3); padding-bottom: 12px; margin-bottom: 12px; }
          .billed-to .label { font-size: 9px; font-weight: 700; color: #64748B; text-transform: uppercase; margin: 0 0 4px 0; }
          .billed-to .name { font-size: 12px; font-weight: 700; color: #1E293B; margin: 0; text-transform: capitalize; }
          .billed-to .sub { font-size: 10px; color: #64748B; margin: 2px 0 0 0; }
          .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
          .info-block .label { font-size: 9px; font-weight: 700; color: #64748B; text-transform: uppercase; margin: 0 0 2px 0; }
          .info-block .value { font-size: 11px; font-weight: 700; color: #1E293B; margin: 0; }
          .items-box { border: 1px solid rgba(168,176,150,0.5); border-radius: 2px; margin-bottom: 16px; }
          .items-header { display: flex; justify-content: space-between; border-bottom: 1px solid rgba(168,176,150,0.5); background: #F8FAF5; padding: 8px 12px; }
          .items-header span { font-size: 9px; font-weight: 700; color: #64748B; text-transform: uppercase; }
          .items-content { padding: 12px; }
          .items-footer { border-top: 1px solid rgba(168,176,150,0.5); background: #F8FAF5; padding: 12px; display: flex; justify-content: space-between; align-items: center; }
          .items-footer .label { font-size: 12px; font-weight: 900; color: #1E293B; text-transform: uppercase; }
          .items-footer .value { font-size: 13px; font-weight: 900; color: #1E293B; }
          .grid-2 { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid #E5E7EB; border-radius: 8px; overflow: hidden; margin-bottom: 24px; }
          .grid-cell { padding: 10px 14px; }
          .grid-cell.left { background: #fff; border-right: 1px solid #E5E7EB; }
          .grid-cell.right { background: #FAFAFA; }
          .grid-cell .label { font-size: 9px; font-weight: 700; text-transform: uppercase; color: #9CA3AF; margin: 0 0 2px 0; }
          .grid-cell .value { font-size: 13px; font-weight: 700; color: #111827; margin: 0; }
          @media print {
            body { background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .container { border: none; max-width: 100%; box-shadow: none; margin: 0; }
            @page { margin: 0.5in; size: A4 portrait; }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo-box">
              <img src="${window.location.origin}/student/logo2.png" alt="KGF Logo" onerror="this.style.display='none';" />
            </div>
            <div class="header-text">
              <h2>KGF Boys Hostel</h2>
              <p class="org">by Kokan Global Foundation</p>
              <p class="doc">Official Invoice</p>
              <p class="addr">KGF Boys Hostel Panvel</p>
            </div>
            <div style="width:64px;"></div>
          </div>
          <div class="content">
            <div class="status-badge-container">
              <span class="status-badge ${statusClass}">${statusText}</span>
            </div>
            <div class="details-box">
              <div class="billed-to">
                <p class="label">Billed To</p>
                <p class="name">${studentInfo.name || '—'}</p>
                <p class="sub">ID: ${studentInfo.studentId || '—'} | Room: ${inv.roomNo || studentInfo.roomNo || '—'}</p>
              </div>
              <div class="info-grid">
                <div class="info-block">
                  <p class="label">Invoice Number</p>
                  <p class="value">${inv.invoiceNumber || inv._id?.slice(-8).toUpperCase() || '—'}</p>
                </div>
                <div class="info-block">
                  <p class="label">Date Issued</p>
                  <p class="value">${inv.createdAt ? new Date(inv.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : new Date().toLocaleDateString('en-GB')}</p>
                </div>
              </div>
              <div style="margin-top:12px;">
                <p class="label" style="font-size:9px; font-weight:700; color:#64748B; text-transform:uppercase; margin:0 0 2px 0;">Due Date</p>
                <p class="value" style="font-size:11px; font-weight:700; color:#1E293B; margin:0;">${inv.dueDate ? (inv.dueDate.includes('/') ? inv.dueDate : new Date(inv.dueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })) : (inv.due || '—')}</p>
              </div>
            </div>

            <div class="items-box">
              <div class="items-header">
                <span>Description</span>
                <span>Amount</span>
              </div>
              <div class="items-content">
                ${itemsHtml}
                <div style="font-size:10px; color:#64748B; margin-bottom:16px; margin-top:16px; white-space:pre-wrap; line-height:1.2; border-top:1px dashed rgba(168,176,150,0.5); padding-top:12px;">Notes: ${inv.description || 'Generated for current billing cycle.'}</div>
                <div style="font-size:10px; color:#64748B; margin-bottom:8px;">UTR / Ref: ${inv.transactionId || inv.razorpayPaymentId || '—'}</div>
                ${inv.paymentMethod ? `<div style="font-size:10px; color:#64748B; margin-bottom:8px;">Payment Method: <span style="text-transform:capitalize;">${inv.paymentMethod.replace(/_/g, ' ')}</span></div>` : ''}
                ${screenshotHtml}
              </div>
              <div class="items-footer" style="background:#F8FAF5;">
                <span class="label">Current Invoice Amount</span>
                <span class="value">Rs. ${(inv.amount || 0).toLocaleString('en-IN')}</span>
              </div>
              ${(() => {
                const allPending = fees.filter(i => (i._id || i.id) !== (inv._id || inv.id));
                const arrears = allPending.reduce((s, i) => s + Math.max(0, (i.amount || 0) - (i.paidAmount || 0)), 0);
                if (arrears > 0) {
                  const itemsStr = allPending.map(i => {
                    const pd = Math.max(0, (i.amount || 0) - (i.paidAmount || 0));
                    if (pd <= 0) return '';
                    const d = i.dueDate ? (typeof i.dueDate === 'string' && i.dueDate.includes('/') ? i.dueDate : new Date(i.dueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })) : '—';
                    const n = (i.invoiceType || i.feeType || i.type || 'Fee').replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase());
                    return `<div style="display:flex;justify-content:space-between;font-size:10px;color:rgba(220,38,38,0.7);margin-bottom:4px;">
                              <span>• Previous ${n} - ${d}</span>
                              <span>Rs. ${pd.toLocaleString("en-IN")}</span>
                            </div>`;
                  }).join('');
                  return `
                    <div style="background:#Fef2f2; border-top:1px solid rgba(168,176,150,0.5); padding:12px;">
                      <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
                        <span style="font-size:11px;font-weight:bold;color:rgba(220,38,38,0.9);text-transform:uppercase;letter-spacing:0.05em;">Previous Balance (Arrears)</span>
                        <span style="font-size:11px;font-weight:bold;color:rgba(220,38,38,0.9);">+ Rs. ${arrears.toLocaleString("en-IN")}</span>
                      </div>
                      <div style="padding-left:8px; border-left:2px solid rgba(220,38,38,0.2);">
                        ${itemsStr}
                      </div>
                    </div>
                    <div class="items-footer" style="background:#F8FAF5; border-top:1px solid rgba(168,176,150,0.5);">
                      <span class="label">Total Payable</span>
                      <span class="value">Rs. ${((inv.amount || 0) + arrears).toLocaleString("en-IN")}</span>
                    </div>
                  `;
                }
                return '';
              })()}
            </div>

            <div class="grid-2">
              <div class="grid-cell left">
                <p class="label">Paid So Far</p>
                <p class="value">Rs. ${paidAmount.toLocaleString('en-IN')}</p>
              </div>
              <div class="grid-cell right">
                <p class="label">Remaining</p>
                <p class="value">Rs. ${(remaining + fees.filter(i => (i._id || i.id) !== (inv._id || inv.id)).reduce((s, i) => s + Math.max(0, (i.amount || 0) - (i.paidAmount || 0)), 0)).toLocaleString('en-IN')}</p>
              </div>
            </div>
          </div>
        </div>
        <script>
          setTimeout(() => { window.print(); }, 500);
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#AAB491]"></div>
      </div>
    );
  }

  const uniqueHistoryFeeTypes = ['All', ...new Set(paymentHistory.map(f => f.feeType))];
  const filteredHistoryFees = paymentHistory.filter(fee => {
    const matchesSearch = fee.feeType?.toLowerCase().includes(historySearch.toLowerCase());
    const matchesFilter = historyFilter === 'All' || fee.feeType === historyFilter;
    return matchesSearch && matchesFilter;
  });
  const paginatedHistoryFees = filteredHistoryFees.slice((historyPage - 1) * itemsPerPage, historyPage * itemsPerPage);
  const historyTotalPages = Math.ceil(filteredHistoryFees.length / itemsPerPage);

  return (
    <div className="bg-[#ffffff] px-6 sm:px-8 lg:px-2.5 py-2 min-h-screen font-sans pb-10">
      <Toaster position="top-right" />
      <div className="max-w-7xl mx-auto space-y-6 mt-4">
        <h2 className="text-xl sm:text-2xl font-semibold mb-6 text-black border-l-4 border-[#4F8CCF] pl-2">
          Make Payments
        </h2>

        {/* Pending Payments */}
        <div className="bg-white rounded-lg shadow-[0_4px_15px_rgba(0,0,0,0.2)] w-full">
          <div className="bg-[#AAB491] px-6 py-3 rounded-t-lg">
            <h2 className="text-lg font-semibold text-black">Pending Payments</h2>
          </div>
          <div className="p-5 sm:p-8">
            {/* Desktop */}
            <div className="hidden sm:block overflow-x-auto">
              {fees.length === 0 ? (
                <div className="text-center py-10">
                  <p className="text-gray-500 font-semibold text-lg">No pending payments found. You are all caught up!</p>
                </div>
              ) : (
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100">
                      <th className="text-left p-4 font-bold text-gray-600">Fee Type</th>
                      <th className="text-left p-4 font-bold text-gray-600">Due Date</th>
                      <th className="text-left p-4 font-bold text-gray-600">Amount (₹)</th>
                      <th className="text-left p-4 font-bold text-gray-600">Status</th>
                      <th className="text-left p-4 font-bold text-gray-600">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fees.map((fee, idx) => (
                      <tr key={idx} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                        <td className="p-4 text-gray-700">{fee.type}</td>
                        <td className="p-4 text-gray-700 font-medium">{fee.dueDate}</td>
                        <td className="p-4 text-gray-900 font-bold">₹{fee.amount?.toLocaleString('en-IN')}</td>
                        <td className="p-4">
                          <span className={`${
                            fee.status === 'overdue' ? 'bg-red-100 text-red-700' :
                            fee.status === 'pending_verification' ? 'bg-blue-100 text-blue-700' :
                            'bg-yellow-100 text-yellow-700'
                          } px-3 py-1 rounded-full text-xs font-bold uppercase`}>
                            {fee.status === 'pending_verification' ? 'Verifying' : fee.status}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => openInvoice(fee, 'view')}
                              className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold px-3 py-1.5 rounded-md text-sm shadow transition-colors flex items-center"
                            >
                              <Eye size={16} className="mr-1" /> View
                            </button>
                            <button
                              onClick={() => { if (onPayNowClick) onPayNowClick(fee, fees); }}
                              disabled={payingId === fee.id || fee.status === 'pending_verification'}
                              className="bg-[#4F8DCF] hover:bg-[#3e72a8] text-white font-semibold px-4 py-1.5 rounded-md text-sm shadow disabled:opacity-50"
                            >
                              {fee.status === 'pending_verification' ? 'Verifying...' : 'Pay Now'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Mobile */}
            <div className="sm:hidden space-y-4">
              {fees.length === 0 ? (
                <div className="text-center py-10">
                  <p className="text-gray-500 font-semibold text-sm">No pending payments found.</p>
                </div>
              ) : (
                fees.map((fee, idx) => (
                  <div key={idx} className="bg-white border border-gray-100 rounded-lg p-4 shadow-sm">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-bold text-gray-800">{fee.type}</h4>
                        <p className="text-xs text-gray-500 mt-1 uppercase font-semibold">Due: {fee.dueDate}</p>
                      </div>
                      <span className={`${fee.status === 'overdue' ? 'bg-red-100 text-red-700' : fee.status === 'pending_verification' ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-700'} px-2.5 py-1 rounded-full text-[10px] font-bold uppercase`}>
                        {fee.status === 'pending_verification' ? 'Verifying' : fee.status}
                      </span>
                    </div>
                    <div className="mt-4 pt-4 border-t border-gray-50 space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-gray-500 font-semibold uppercase">Amount</span>
                        <span className="text-lg font-bold text-gray-900">₹{fee.amount?.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => openInvoice(fee, 'view')}
                          className="flex-1 flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2.5 rounded-md text-xs transition-colors"
                        >
                          <Eye size={14} className="mr-1" /> View
                        </button>
                        <button
                          onClick={() => { if (onPayNowClick) onPayNowClick(fee, fees); }}
                          disabled={fee.status === 'pending_verification'}
                          className="flex-[2] flex items-center justify-center bg-[#4F8DCF] hover:bg-[#3e72a8] text-white font-semibold py-2.5 rounded-md text-xs shadow disabled:opacity-50 transition-colors"
                        >
                          {fee.status === 'pending_verification' ? 'Verifying...' : 'Pay Now'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

      {/* Payment History Table */}
      <div className="bg-white rounded-lg shadow-[0_4px_15px_rgba(0,0,0,0.2)] w-full overflow-hidden mt-6">
        <div className="bg-[#AAB491] px-6 py-3 rounded-t-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <h2 className="text-lg font-semibold text-black">Payment History</h2>
          <div className="flex gap-3 w-full sm:w-auto">
            <input
              type="text"
              placeholder="Search history..."
              className="px-3 py-1.5 rounded-md border border-gray-300 text-sm w-full sm:w-48 focus:outline-none focus:border-[#8b9674] text-black"
              value={historySearch}
              onChange={(e) => { setHistorySearch(e.target.value); setHistoryPage(1); }}
            />
            <select
              className="px-3 py-1.5 rounded-md border border-gray-300 text-sm focus:outline-none focus:border-[#8b9674] text-black"
              value={historyFilter}
              onChange={(e) => { setHistoryFilter(e.target.value); setHistoryPage(1); }}
            >
              {uniqueHistoryFeeTypes.map(type => (
                <option key={type} value={type}>{type === 'All' ? 'All Fee Types' : type}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="p-5 sm:p-8">
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left p-4 font-bold text-gray-600">Date</th>
                  <th className="text-left p-4 font-bold text-gray-600">Fee Type</th>
                  <th className="text-left p-4 font-bold text-gray-600">Billing Cycle</th>
                  <th className="text-left p-4 font-bold text-gray-600">Amount (₹)</th>
                  <th className="text-left p-4 font-bold text-gray-600">Reference</th>
                  <th className="text-left p-4 font-bold text-gray-600">Status</th>
                  <th className="text-left p-4 font-bold text-gray-600">Action</th>
                </tr>
              </thead>
              <tbody>
                {paymentHistory.length === 0 ? (
                  <tr><td colSpan="7" className="text-center p-10 text-gray-400">No payment records found</td></tr>
                ) : paginatedHistoryFees.length === 0 ? (
                  <tr><td colSpan="7" className="text-center p-10 text-gray-500">No matching history found</td></tr>
                ) : (
                  paginatedHistoryFees.map((item, idx) => {
                    const billingCycle = (item.billingCycleStart && item.billingCycleEnd)
                      ? `${new Date(item.billingCycleStart).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} – ${new Date(item.billingCycleEnd).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`
                      : '—';
                    return (
                      <tr key={idx} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                        <td className="p-4 text-gray-700 font-medium">
                          {new Date(item.paidDate || item.updatedAt || item.dueDate).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                        </td>
                        <td className="p-4 text-gray-700">{item.feeType}</td>
                        <td className="p-4 text-gray-500 text-sm">{billingCycle}</td>
                        <td className="p-4 text-gray-900 font-bold">₹{item.amount?.toLocaleString('en-IN')}</td>
                        <td className="p-4 text-gray-500 text-sm">{item.transactionId || item.razorpayPaymentId || (item._id ? `TRX-${item._id.substring(0, 8).toUpperCase()}` : '—')}</td>
                        <td className="p-4">
                          <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold uppercase">Paid</span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => openInvoice(item, 'view')}
                              className="flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md px-3 py-1.5 transition-colors text-sm"
                            >
                              <Eye size={16} className="mr-1" /> View
                            </button>
                            <button
                              onClick={() => openInvoice(item, 'download')}
                              className="flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md px-3 py-1.5 transition-colors text-sm"
                            >
                              <Download size={16} className="mr-1" /> Receipt
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile History */}
          <div className="sm:hidden space-y-4">
            {paymentHistory.length === 0 ? (
              <div className="text-center p-8 text-gray-400 bg-gray-50 rounded-lg">No payment records found</div>
            ) : paginatedHistoryFees.length === 0 ? (
              <div className="text-center p-8 text-gray-500 bg-gray-50 rounded-lg">No matching history found</div>
            ) : (
              paginatedHistoryFees.map((item, idx) => (
                <div key={idx} className="bg-white border border-gray-100 rounded-lg p-4 shadow-sm">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="font-bold text-gray-800">{item.feeType}</h4>
                      <p className="text-sm text-gray-500 mt-1">
                        {new Date(item.paidDate || item.updatedAt || item.dueDate).toLocaleDateString('en-GB')}
                      </p>
                    </div>
                    <span className="bg-green-100 text-green-700 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase">Paid</span>
                  </div>
                  <div className="mt-4 pt-4 border-t border-gray-50 space-y-3">
                    <div className="text-xs text-gray-500 flex justify-between items-center">
                      <span>Ref: {item.transactionId || (item._id ? `TRX-${item._id.substring(0, 8).toUpperCase()}` : '—')}</span>
                      <span className="text-lg font-bold text-gray-900">₹{item.amount?.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => openInvoice(item, 'view')}
                        className="flex-1 flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md py-2 transition-colors text-sm font-medium"
                      >
                        <Eye size={16} className="mr-1" /> View
                      </button>
                      <button
                        onClick={() => openInvoice(item, 'download')}
                        className="flex-1 flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md py-2 transition-colors text-sm font-medium"
                      >
                        <Download size={16} className="mr-1" /> Receipt
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {historyTotalPages > 1 && (
            <div className="flex justify-end items-center space-x-2 mt-6 pt-6 border-t border-gray-100">
              <button
                onClick={() => setHistoryPage(p => Math.max(1, p - 1))}
                disabled={historyPage === 1}
                className="px-3 py-1 rounded bg-gray-100 text-gray-600 disabled:opacity-50 hover:bg-gray-200 transition-colors text-sm font-medium"
              >Prev</button>
              <span className="text-sm text-gray-600 font-medium">Page {historyPage} of {historyTotalPages}</span>
              <button
                onClick={() => setHistoryPage(p => Math.min(historyTotalPages, p + 1))}
                disabled={historyPage === historyTotalPages}
                className="px-3 py-1 rounded bg-gray-100 text-gray-600 disabled:opacity-50 hover:bg-gray-200 transition-colors text-sm font-medium"
              >Next</button>
            </div>
          )}
        </div>
      </div>
    </div>
    </div>
  );
}