"use client";

import { useState, useEffect } from "react";
import { MapPin, Phone, Clock, Mail, Droplet, ArrowLeft } from "lucide-react";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function BloodBankDetailPage({ params }) {
  const [bloodBank, setBloodBank] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchBloodBank();
  }, []);

  const fetchBloodBank = async () => {
    try {
      const response = await fetch(`/api/blood-banks/${params.id}`);

      if (!response.ok) {
        throw new Error("Blood bank not found");
      }

      const data = await response.json();
      setBloodBank(data.bloodBank);
      setLoading(false);
    } catch (err) {
      console.error("Error fetching blood bank:", err);
      setError(err.message);
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "available":
        return "bg-green-100 text-green-800 border-green-300";
      case "low":
        return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case "unavailable":
        return "bg-red-100 text-red-800 border-red-300";
      default:
        return "bg-gray-100 text-gray-800 border-gray-300";
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "available":
        return "Available";
      case "low":
        return "Low Stock";
      case "unavailable":
        return "Not Available";
      default:
        return "Unknown";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-red-600 border-t-transparent"></div>
          <p className="mt-4 text-gray-600">Loading blood bank details...</p>
        </div>
      </div>
    );
  }

  if (error || !bloodBank) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-lg shadow-md p-8 max-w-md w-full text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Blood Bank Not Found
          </h2>
          <p className="text-gray-600 mb-6">
            {error || "The requested blood bank could not be found."}
          </p>
          <a
            href="/"
            className="bg-red-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-red-700 transition inline-block"
          >
            Back to Home
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-red-600 text-white shadow-lg">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <a
            href="/"
            className="text-sm hover:underline mb-2 flex items-center gap-2"
          >
            <ArrowLeft size={16} />
            Back to Home
          </a>
          <h1 className="text-3xl font-bold flex items-center gap-3 mt-2">
            <Droplet size={36} fill="white" />
            {bloodBank.name}
          </h1>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                Contact Information
              </h2>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <MapPin
                    size={20}
                    className="text-red-600 mt-1 flex-shrink-0"
                  />
                  <div>
                    <p className="font-semibold text-gray-900">Address</p>
                    <p className="text-gray-700">{bloodBank.address}</p>
                    <p className="text-gray-700">{bloodBank.city}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Phone size={20} className="text-red-600 flex-shrink-0" />
                  <div>
                    <p className="font-semibold text-gray-900">Phone</p>
                    <a
                      href={`tel:${bloodBank.phone}`}
                      className="text-red-600 hover:underline"
                    >
                      {bloodBank.phone}
                    </a>
                  </div>
                </div>
                {bloodBank.email && (
                  <div className="flex items-center gap-3">
                    <Mail size={20} className="text-red-600 flex-shrink-0" />
                    <div>
                      <p className="font-semibold text-gray-900">Email</p>
                      <a
                        href={`mailto:${bloodBank.email}`}
                        className="text-red-600 hover:underline"
                      >
                        {bloodBank.email}
                      </a>
                    </div>
                  </div>
                )}
                <div className="flex items-center gap-3">
                  <Clock size={20} className="text-red-600 flex-shrink-0" />
                  <div>
                    <p className="font-semibold text-gray-900">
                      Operating Hours
                    </p>
                    <p className="text-gray-700">{bloodBank.operating_hours}</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-200">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${bloodBank.latitude},${bloodBank.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-red-600 text-white px-4 py-3 rounded-lg font-semibold hover:bg-red-700 transition text-center block"
                >
                  Get Directions
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-900">
                  Blood Availability
                </h2>
                {bloodBank.availability?.[0]?.last_updated && (
                  <p className="text-sm text-gray-500">
                    Last updated:{" "}
                    {new Date(
                      bloodBank.availability[0].last_updated,
                    ).toLocaleString()}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {BLOOD_GROUPS.map((group) => {
                  const availability = bloodBank.availability?.find(
                    (a) => a.blood_group === group,
                  );
                  const status = availability?.status || "unavailable";
                  const units = availability?.units_available || 0;

                  return (
                    <div
                      key={group}
                      className={`border-2 rounded-lg p-4 ${getStatusColor(status)}`}
                    >
                      <div className="text-center">
                        <div className="text-3xl font-bold mb-2">{group}</div>
                        <div className="text-sm font-semibold mb-1">
                          {getStatusBadge(status)}
                        </div>
                        {status === "available" && (
                          <div className="text-lg font-bold">{units} units</div>
                        )}
                        {status === "low" && (
                          <div className="text-sm font-semibold">
                            {units} units left
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 p-4 bg-blue-50 border-l-4 border-blue-400 rounded">
                <p className="text-sm text-blue-800">
                  <strong>Note:</strong> Blood availability is updated
                  regularly. Please call the blood bank to confirm availability
                  before visiting.
                </p>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6 mt-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                Need Blood Urgently?
              </h2>
              <p className="text-gray-700 mb-4">
                If you need blood urgently and it's not available here, you can
                submit an emergency request to notify all users and blood banks
                in your area.
              </p>
              <a
                href="/emergency-request"
                className="bg-yellow-400 text-red-900 px-6 py-3 rounded-lg font-bold hover:bg-yellow-300 transition inline-block"
              >
                Submit Emergency Request
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
