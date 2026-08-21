'use client';

import React, { useState, useEffect } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';

export default function Refunds() {
  const [refundType, setRefundType] = useState('');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [refunds, setRefunds] = useState([]);
  const [otherRefundType, setOtherRefundType] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedRefund, setSelectedRefund] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const studentId = typeof window !== 'undefined' ? localStorage.getItem('studentId') : null;

  const fetchRefunds = async () => {
    try {
      const res = await api.get(`/refunds`);
      setRefunds(res.data?.refunds || []);
    } catch (error) {
      console.error('Error fetching refund history:', error);
    }
  };

  // Handle Refund Type Change and Auto-fetch Security Deposit
  const handleRefundTypeChange = async (e) => {
    const selectedType = e.target.value;
    setRefundType(selectedType);

    if (selectedType === 'Security Deposit') {
      try {
        const res = await api.get('/feeStatus');
        if (res.data?.fees) {
          const invoices = res.data.fees;
          let secDepositAmount = 0;
          
          invoices.forEach(inv => {
            const status = inv.status?.toLowerCase();
            // Only consider paid or completed invoices
            if (status === 'paid' || status === 'completed') {
              if (inv.feeType?.toLowerCase().includes('security') || inv.invoiceType?.toLowerCase().includes('security')) {
                secDepositAmount += Number(inv.amount || 0);
              } else if (inv.items && Array.isArray(inv.items)) {
                const sdItem = inv.items.find(item => {
                  const cat = (item.categoryName || item.invoiceType || '').toLowerCase();
                  return cat.includes('security');
                });
                if (sdItem) {
                  secDepositAmount += Number(sdItem.amount || 0);
                }
              }
            }
          });

          if (secDepositAmount > 0) {
            setAmount(secDepositAmount.toString());
            toast.success('Security Deposit amount fetched successfully');
          } else {
            setAmount('0');
            toast.error('No paid Security Deposit found');
          }
        }
      } catch (err) {
        console.error('Failed to fetch security deposit amount', err);
        toast.error('Could not auto-fetch Security Deposit');
      }
    } else {
      setAmount('');
    }
  };

  // Submit refund form
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!refundType || !amount || !reason) return alert('All fields are required');

    setLoading(true);
    try {
      await api.post('/refund', {
        refundType,
        amount,
        reason,
        otherRefundType: refundType === 'Others' ? otherRefundType : '',
      });

      toast.success('Request submitted');
      // Clear form
      setRefundType('');
      setAmount('');
      setReason('');
      fetchRefunds();
    } catch (err) {
      console.error('Error submitting refund:', err);
      toast.error('Failed to submit refund request');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  useEffect(() => {
    if (studentId) {
      fetchRefunds();
    }
  }, [studentId]);

  return (
    <div className="w-full min-h-screen bg-white text-black pt-8 pb-6 sm:pb-10 sm:px-6 dark:bg-white overflow-hidden">
      <h2 className="text-lg sm:text-xl md:text-2xl font-semibold text-black border-l-4 border-[#4F8CCF] pl-2 mb-4 sm:mb-9">
        Refunds
      </h2>

      {/* Refund Application Form */}
      <div className="mt-[-10px] ml-0.5">
        <div className="bg-white rounded-lg sm:rounded-xl shadow-[0_4px_16px_rgba(0,0,0,0.25)] mb-6 sm:mb-8 lg:mb-10 w-full">
          <div className="bg-[#A4B494] text-white rounded-t-lg sm:rounded-t-xl px-4 sm:px-6 md:px-8 lg:px-10 py-3 sm:py-4 lg:py-5 font-semibold text-sm sm:text-base md:text-lg lg:text-xl">
            Refund Application Form
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-3 sm:space-y-4 md:space-y-6 lg:space-y-8 px-4 sm:px-6 md:px-8 lg:px-10 py-4 sm:py-6 md:py-8 lg:py-10"
          >
            <div>
              <label className="block mb-2 text-sm sm:text-base font-semibold text-gray-800">
                Refund Type
              </label>
              <select
                value={refundType}
                onChange={handleRefundTypeChange}
                className="w-full px-4 py-3 rounded-md shadow-md border border-gray-300 text-sm sm:text-base"
              >
                <option value="">Choose Refund Type</option>
                <option value="Security Deposit">Security Deposit</option>
                <option value="Others">Others</option>
              </select>
              <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-sm font-semibold text-red-600 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Only Security Deposit is refundable.
              </div>
              {refundType === 'Others' && (
                <div className="mt-3">
                  <label className="block mt-8 text-sm sm:text-base font-semibold text-gray-800">
                    Specify:
                  </label>
                  <input
                    type="text"
                    value={otherRefundType}
                    onChange={(e) => setOtherRefundType(e.target.value)}
                    className="w-full px-4 py-3 rounded-md shadow-md border border-gray-300 text-sm sm:text-base placeholder:text-gray-400"
                    required
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block mb-2 text-sm sm:text-base font-semibold text-gray-800">
                Amount
              </label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter the Amount"
                className="w-full px-4 py-3 rounded-md shadow-md border border-gray-300 text-sm sm:text-base placeholder:text-gray-400"
                min="0"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-start gap-3">
              <label className="text-sm sm:text-base font-semibold sm:pt-2 whitespace-nowrap">
                Reason For Refund:
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={8}
                className="w-full px-3 sm:px-4 py-2 sm:py-3 rounded-lg shadow-md h-full sm:h-full resize-none border border-gray-300 text-sm sm:text-base md:text-lg"
                placeholder="Enter the reason for refund"
                required
              />
            </div>

            <div className="flex justify-center pt-4">
              <button
                type="submit"
                className="bg-[#BEC5AD] text-black px-6 sm:px-8 py-2.5 sm:py-3 rounded-md shadow hover:opacity-90 text-sm sm:text-base font-medium w-full sm:w-auto"
              >
                {loading ? 'Submitting...' : 'Submit'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Refund History */}
      <div className="bg-white min-h-[300px] sm:min-h-[400px] md:min-h-[450px] rounded-lg sm:rounded-xl shadow-[0_4px_16px_rgba(0,0,0,0.25)] px-4 sm:px-6 md:px-8 lg:px-10 py-4 sm:py-6 md:py-8 lg:py-10 w-full">
        <h3 className="text-sm sm:text-base md:text-lg lg:text-xl font-semibold mb-4 sm:mb-6 lg:mb-8 text-gray-800">
          Refund History
        </h3>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm md:text-base lg:text-lg text-gray-800 min-w-full">
            <thead className="bg-gray-200 text-left">
              <tr>
                <th className="p-3 md:p-4 lg:p-5 font-semibold text-sm md:text-base lg:text-lg">Refund Type</th>
                <th className="p-3 md:p-4 lg:p-5 font-semibold text-sm md:text-base lg:text-lg">Requested Date</th>
                <th className="p-3 md:p-4 lg:p-5 font-semibold text-sm md:text-base lg:text-lg">Amount</th>
                <th className="p-3 md:p-4 lg:p-5 font-semibold text-sm md:text-base lg:text-lg">Reason</th>
                <th className="p-3 md:p-4 lg:p-5 font-semibold text-sm md:text-base lg:text-lg">Status</th>
                <th className="p-3 md:p-4 lg:p-5 font-semibold text-sm md:text-base lg:text-lg text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {refunds.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-6 md:py-8 text-gray-500 text-sm md:text-base">
                    No refund requests found.
                  </td>
                </tr>
              ) : (
                refunds.map((refund, index) => (
                  <tr key={index} className="bg-white border-b border-gray-100 hover:bg-gray-50">
                    <td className="p-3 md:p-4 lg:p-5 text-sm md:text-base lg:text-lg font-medium">
                      {
                        refund.refundType === 'Others' && refund.otherRefundType
                          ? `Other (${refund.otherRefundType})`
                          : refund.refundType
                      }
                    </td>
                    <td className="p-3 md:p-4 lg:p-5 text-sm md:text-base lg:text-lg">{formatDate(refund.requestedAt)}</td>
                    <td className="p-3 md:p-4 lg:p-5 text-sm md:text-base lg:text-lg font-medium">₹{refund.amount}</td>
                    <td className="p-3 md:p-4 lg:p-5 text-sm md:text-base lg:text-lg max-w-xs truncate">{refund.reason}</td>
                    <td className="p-3 md:p-4 lg:p-5">
                      <span
                        className={`px-2 md:px-3 py-1 md:py-2 rounded-md text-xs md:text-sm font-medium ${refund.status === 'approved'
                          ? 'bg-green-500 text-white'
                          : refund.status === 'rejected'
                            ? 'bg-red-500 text-white'
                            : 'bg-[#4F8DCF] text-white'
                          }`}
                      >
                        {refund.status ? refund.status.charAt(0).toUpperCase() + refund.status.slice(1) : 'Pending'}
                      </span>
                    </td>
                    <td className="p-3 md:p-4 lg:p-5 text-center">
                      <button 
                        onClick={() => {
                          setSelectedRefund(refund);
                          setShowModal(true);
                        }}
                        className="bg-[#BEC5AD] hover:opacity-90 text-black px-3 py-1 md:py-1.5 rounded text-xs md:text-sm font-medium transition-opacity"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards View */}
        <div className="md:hidden space-y-3 sm:space-y-4">
          {refunds.length === 0 ? (
            <div className="text-center py-6 sm:py-8 text-gray-500 text-sm sm:text-base">
              No refund requests found.
            </div>
          ) : (
            refunds.map((refund, index) => (
              <div key={index} className="bg-gray-50 rounded-lg p-3 sm:p-4 border border-gray-200">
                <div className="space-y-2 sm:space-y-3">
                  <div className="flex justify-between items-start">
                    <span className="text-xs sm:text-sm font-semibold text-gray-600">Refund Type:</span>
                    <span className="text-sm sm:text-base font-medium text-gray-800">
                      {
                        refund.refundType === 'Others' && refund.otherRefundType
                          ? `Other (${refund.otherRefundType})`
                          : refund.refundType
                      }
                    </span>
                  </div>
                  <div className="flex justify-between items-start">
                    <span className="text-xs sm:text-sm font-semibold text-gray-600">Date:</span>
                    <span className="text-sm sm:text-base text-gray-800">{formatDate(refund.requestedAt)}</span>
                  </div>
                  <div className="flex justify-between items-start">
                    <span className="text-xs sm:text-sm font-semibold text-gray-600">Amount:</span>
                    <span className="text-sm sm:text-base font-medium text-gray-800">₹{refund.amount}</span>
                  </div>
                  <div className="flex justify-between items-start">
                    <span className="text-xs sm:text-sm font-semibold text-gray-600">Reason:</span>
                    <span className="text-sm sm:text-base text-gray-800 text-right max-w-[60%]">{refund.reason}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs sm:text-sm font-semibold text-gray-600">Status:</span>
                    <span
                      className={`px-2 sm:px-3 py-1 sm:py-2 rounded-md text-xs sm:text-sm font-medium ${refund.status === 'approved'
                        ? 'bg-green-500 text-white'
                        : refund.status === 'rejected'
                          ? 'bg-red-500 text-white'
                          : 'bg-[#4F8DCF] text-white'
                        }`}
                    >
                      {refund.status ? refund.status.charAt(0).toUpperCase() + refund.status.slice(1) : 'Pending'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-gray-100 mt-2">
                    <span className="text-xs sm:text-sm font-semibold text-gray-600">Action:</span>
                    <button 
                      onClick={() => {
                        setSelectedRefund(refund);
                        setShowModal(true);
                      }}
                      className="bg-[#BEC5AD] hover:opacity-90 text-black px-4 py-1.5 rounded text-xs sm:text-sm font-medium transition-opacity"
                    >
                      View
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {showModal && selectedRefund && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm font-sans">
          <div className="bg-white/95 backdrop-blur-md border border-white/20 rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.12)] w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50 rounded-t-xl">
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <span className="text-blue-500 text-2xl leading-none">ⓘ</span> Refund Details
              </h2>
              <button 
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors text-2xl leading-none"
              >
                &times;
              </button>
            </div>
            
            <div className="p-6 md:p-8 space-y-6">
              {/* Header Info */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                  <span className="text-xs text-gray-500 font-semibold uppercase">Refund ID</span>
                  <p className="font-mono text-sm font-bold text-gray-800 mt-1">{selectedRefund.refundId || "N/A"}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                  <span className="text-xs text-gray-500 font-semibold uppercase">Date</span>
                  <p className="text-sm font-bold text-gray-800 mt-1">{formatDate(selectedRefund.requestedAt)}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                  <span className="text-xs text-gray-500 font-semibold uppercase">Status</span>
                  <div className="mt-1">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${
                      selectedRefund.status === 'completed' || selectedRefund.status === 'approved' 
                        ? 'bg-green-100 text-green-700 border border-green-200'
                        : selectedRefund.status === 'rejected'
                          ? 'bg-red-100 text-red-700 border border-red-200'
                          : 'bg-yellow-100 text-yellow-700 border border-yellow-200'
                    }`}>
                      {selectedRefund.status ? selectedRefund.status.charAt(0).toUpperCase() + selectedRefund.status.slice(1) : 'Pending'}
                    </span>
                  </div>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                  <span className="text-xs text-gray-500 font-semibold uppercase">Total Amount</span>
                  <p className="text-sm font-bold text-gray-800 mt-1">₹{selectedRefund.amount}</p>
                </div>
              </div>

              {/* Financial Breakdown */}
              <div>
                <h4 className="text-sm font-bold text-gray-700 border-b pb-2 mb-3">Financial Breakdown</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <span className="text-xs text-gray-500">Fees</span>
                    <p className="font-medium text-gray-800">₹{selectedRefund.fees || 0}</p>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">Security Deposit</span>
                    <p className="font-medium text-gray-800">
                      {selectedRefund.securityDeposit ? `₹${selectedRefund.securityDeposit}` : `₹${selectedRefund.amount}`}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">Deduction</span>
                    <p className="font-medium text-red-600">₹{selectedRefund.deduction || 0}</p>
                  </div>
                </div>
                {selectedRefund.deductionReason && (
                  <div className="mt-3 bg-red-50 p-3 rounded border border-red-100">
                    <span className="text-xs text-red-800 font-semibold block mb-1">Deduction Reason</span>
                    <p className="text-sm text-red-700 italic">{selectedRefund.deductionReason}</p>
                  </div>
                )}
              </div>

              {/* Refund Reason */}
              <div>
                <h4 className="text-sm font-bold text-gray-700 border-b pb-2 mb-3">Reason for Refund</h4>
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                  <p className="text-sm text-gray-800 whitespace-pre-wrap">{selectedRefund.reason}</p>
                </div>
              </div>

              {/* Payment Details (if completed) */}
              {selectedRefund.status === 'completed' && (
                <div>
                  <h4 className="text-sm font-bold text-gray-700 border-b pb-2 mb-3">Payment Details</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <span className="text-xs text-gray-500">Payment Method</span>
                      <p className="font-medium text-gray-800 capitalize">{selectedRefund.paymentMethod ? selectedRefund.paymentMethod.replace('_', ' ') : "N/A"}</p>
                    </div>
                    {selectedRefund.paymentMethod === 'cheque' && (
                      <>
                        <div>
                          <span className="text-xs text-gray-500">Cheque Number</span>
                          <p className="font-medium text-gray-800">{selectedRefund.chequeNumber || "N/A"}</p>
                        </div>
                        <div>
                          <span className="text-xs text-gray-500">Bank Name</span>
                          <p className="font-medium text-gray-800">{selectedRefund.bankName || "N/A"}</p>
                        </div>
                        <div>
                          <span className="text-xs text-gray-500">Cheque Date</span>
                          <p className="font-medium text-gray-800">{selectedRefund.chequeDate ? new Date(selectedRefund.chequeDate).toLocaleDateString("en-IN") : "N/A"}</p>
                        </div>
                      </>
                    )}
                  </div>
                  {selectedRefund.paymentMethod === 'cheque' && selectedRefund.chequeImage && (
                    <div className="mt-4">
                      <span className="text-xs text-gray-500 block mb-2">Cheque Image / Screenshot</span>
                      <a href={`http://localhost:5224${selectedRefund.chequeImage}`} target="_blank" rel="noopener noreferrer">
                        <img src={`http://localhost:5224${selectedRefund.chequeImage}`} alt="Cheque Screenshot" className="max-h-48 w-auto rounded border border-gray-200 hover:opacity-90 transition-opacity" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Admin Notes */}
              {selectedRefund.adminNotes && (
                <div>
                  <h4 className="text-sm font-bold text-gray-700 border-b pb-2 mb-3">Admin Notes</h4>
                  <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                    <p className="text-sm text-gray-800 whitespace-pre-wrap">{selectedRefund.adminNotes}</p>
                  </div>
                </div>
              )}

              {/* Processing Info */}
              <div>
                <h4 className="text-sm font-bold text-gray-700 border-b pb-2 mb-3">Processing Details</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className="text-xs text-gray-500">Processed By</span>
                    <p className="font-medium text-gray-800">{selectedRefund.processedBy?.adminId || "N/A"}</p>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">Processed Date</span>
                    <p className="font-medium text-gray-800">{selectedRefund.processedDate ? new Date(selectedRefund.processedDate).toLocaleDateString("en-IN") : "N/A"}</p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="p-6 border-t border-gray-100 flex justify-end bg-gray-50 rounded-b-xl">
              <button 
                onClick={() => setShowModal(false)}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-6 py-2 rounded-lg font-bold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}