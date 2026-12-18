
import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import API from "../services/api";

function AdminQRScanner() {
  const scannerRef = useRef(null);
  const processingRef = useRef(false);

  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [scanning, setScanning] = useState(false);

  const stopScanner = async () => {
    try {
      if (scannerRef.current?.isScanning) {
        await scannerRef.current.stop();
      }
    } catch (err) {
      console.error("Scanner stop error:", err);
    }

    setScanning(false);
  };

  const verifyTicket = async (decodedText) => {
    if (processingRef.current) return;

    processingRef.current = true;
    setError("");
    setResult(null);

    try {
      const qrData = JSON.parse(decodedText);
      const bookingReference = qrData.bookingReference;

      if (!bookingReference) {
        throw new Error("Invalid QR code");
      }

      await stopScanner();

      const response = await API.post("/admin/verify-ticket", {
        bookingReference,
      });

      setResult(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Ticket verification failed"
      );
    } finally {
      processingRef.current = false;
    }
  };

  const startScanner = async () => {
    try {
      setError("");
      setResult(null);
      processingRef.current = false;

      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode("qr-reader");
      }

      await scannerRef.current.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        verifyTicket,
        () => {}
      );

      setScanning(true);
    } catch (err) {
      console.error("Camera error:", err);
      setError(
        "Camera start nahi ho paya. Camera permission check karo."
      );
    }
  };

  useEffect(() => {
    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(console.error);
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="mx-auto max-w-xl rounded-xl bg-white p-6 shadow">
        <h1 className="mb-2 text-2xl font-bold">
          Admin QR Ticket Scanner
        </h1>

        <p className="mb-5 text-gray-600">
          Scan customer QR code to verify event ticket.
        </p>

        <div
          id="qr-reader"
          className="mb-5 w-full overflow-hidden"
        />

        {!scanning && (
          <button
            onClick={startScanner}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 text-white hover:bg-blue-700"
          >
            Start QR Scanner
          </button>
        )}

        {scanning && (
          <button
            onClick={stopScanner}
            className="w-full rounded-lg bg-gray-700 px-4 py-3 text-white"
          >
            Stop Scanner
          </button>
        )}

        {/* Successful Verification */}
        {result && (
          <div className="mt-5 rounded-xl border border-green-300 bg-green-50 p-5 text-green-800">
            <h2 className="text-xl font-bold">
              Ticket Verified Successfully!
            </h2>

            <p className="mt-2">{result.message}</p>

            <div className="mt-4 space-y-3 text-sm">
              <p>
                <strong>Booking Reference:</strong>{" "}
                {result.booking?.bookingReference}
              </p>

              <p>
                <strong>Event:</strong>{" "}
                {result.booking?.event?.title}
              </p>

              <p>
                <strong>Customer:</strong>{" "}
                {result.booking?.user?.name}
              </p>

              <p>
                <strong>Email:</strong>{" "}
                {result.booking?.user?.email}
              </p>

              <p>
                <strong>Ticket Status:</strong>{" "}
                <span className="font-bold text-red-600">
                  {result.booking?.ticketStatus}
                </span>
              </p>

              <p>
                <strong>Booking Status:</strong>{" "}
                {result.booking?.status}
              </p>

              <p>
                <strong>Event City:</strong>{" "}
                {result.booking?.event?.city}
              </p>

              <p>
                <strong>Venue:</strong>{" "}
                {result.booking?.event?.venue}
              </p>
            </div>
          </div>
        )}

        {/* Verification Error */}
        {error && (
          <div className="mt-5 rounded-lg border border-red-300 bg-red-50 p-4 text-red-700">
            <h2 className="font-bold">Verification Failed</h2>
            <p className="mt-1">{error}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminQRScanner;
