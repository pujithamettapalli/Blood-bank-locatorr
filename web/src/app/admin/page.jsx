"use client";

import { useState, useEffect } from "react";
import { Settings, Droplet, Users, AlertCircle } from "lucide-react";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const STATUS_OPTIONS = ["available", "low", "unavailable"];

export default function AdminDashboard() {
  const [bloodBanks, setBloodBanks] = useState([]);
  const [selectedBank, setSelectedBank] = useState(null);
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [banksRes, donorsRes] = await Promise.all([
        fetch("/api/blood-banks"),
        fetch("/api/donor-availability"),
      ]);

      if (!banksRes.ok || !donorsRes.ok) {
        throw new Error("Failed to fetch data");
      }

      const banksData = await banksRes.json();
      const donorsData = await donorsRes.json();

      setBloodBanks(banksData.bloodBanks || []);
      setDonors(donorsData.donors || []);

      if (banksData.bloodBanks && banksData.bloodBanks.length > 0) {
        setSelectedBank(banksData.bloodBanks[0]);
      }

      setLoading(false);
    } catch (error) {
      console.error("Error fetching data:", error);
      setLoading(false);
    }
  };

  const updateAvailability = async (bloodGroup, status, units) => {
    if (!selectedBank) return;

    setUpdating(true);
    setMessage(null);

    try {
      const response = await fetch("/api/blood-availability", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bloodBankId: selectedBank.id,
          bloodGroup,
          status,
          unitsAvailable: parseInt(units),
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update availability");
      }

      setMessage({
        type: "success",
        text: `${bloodGroup} availability updated successfully!`,
      });

      await fetchData();

      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      console.error("Error updating availability:", error);
      setMessage({
        type: "error",
        text: "Failed to update availability. Please try again.",
      });
    } finally {
      setUpdating(false);
    }
  };

  const toggleDonorAvailability = async (donorId, currentStatus) => {
    try {
      const response = await fetch("/api/donor-availability", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: donorId,
          isAvailable: !currentStatus,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update donor availability");
      }

      await fetchData();
      setMessage({ type: "success", text: "Donor availability updated!" });
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      console.error("Error updating donor:", error);
      setMessage({
        type: "error",
        text: "Failed to update donor availability.",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-red-600 border-t-transparent"></div>
          <p className="mt-4 text-gray-600">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-gray-900 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <a href="/" className="text-sm hover:underline mb-2 block">
            &larr; Back to Home
          </a>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Settings size={36} />
            Admin Dashboard
          </h1>
          <p className="mt-2 text-gray-300">
            Manage blood bank availability and donor registrations
          </p>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {message && (
          <div
            className={`mb-6 p-4 rounded-lg ${
              message.type === "success"
                ? "bg-green-50 border-l-4 border-green-500 text-green-800"
                : "bg-red-50 border-l-4 border-red-500 text-red-800"
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Droplet size={24} className="text-red-600" />
                Update Blood Availability
              </h2>

              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Select Blood Bank
                </label>
                <select
                  value={selectedBank?.id || ""}
                  onChange={(e) => {
                    const bank = bloodBanks.find(
                      (b) => b.id === parseInt(e.target.value),
                    );
                    setSelectedBank(bank);
                  }}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-red-500 focus:outline-none"
                >
                  {bloodBanks.map((bank) => (
                    <option key={bank.id} value={bank.id}>
                      {bank.name} - {bank.city}
                    </option>
                  ))}
                </select>
              </div>

              {selectedBank && (
                <div className="space-y-4">
                  {BLOOD_GROUPS.map((group) => {
                    const availability = selectedBank.availability?.find(
                      (a) => a.blood_group === group,
                    );
                    const currentStatus = availability?.status || "unavailable";
                    const currentUnits = availability?.units_available || 0;

                    return (
                      <BloodGroupEditor
                        key={group}
                        bloodGroup={group}
                        currentStatus={currentStatus}
                        currentUnits={currentUnits}
                        onUpdate={updateAvailability}
                        updating={updating}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Users size={24} className="text-green-600" />
                Registered Donors
              </h2>

              {donors.length === 0 ? (
                <p className="text-gray-500 text-center py-4">
                  No donors registered yet
                </p>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {donors.map((donor) => (
                    <div
                      key={donor.id}
                      className="border border-gray-200 rounded-lg p-3"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-bold text-gray-900">
                            {donor.donor_name}
                          </p>
                          <p className="text-sm text-gray-600">{donor.city}</p>
                        </div>
                        <span className="text-lg font-bold text-red-600">
                          {donor.blood_group}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">
                        {donor.contact_number}
                      </p>
                      <button
                        onClick={() =>
                          toggleDonorAvailability(donor.id, donor.is_available)
                        }
                        className={`mt-2 w-full px-3 py-1 rounded text-sm font-semibold ${
                          donor.is_available
                            ? "bg-green-100 text-green-800 hover:bg-green-200"
                            : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                        }`}
                      >
                        {donor.is_available ? "Available" : "Unavailable"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-blue-50 border-l-4 border-blue-400 rounded-lg p-4 mt-6">
              <p className="text-sm text-blue-800">
                <strong>Tip:</strong> Keep blood availability updated regularly
                to help people find blood when they need it most.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function BloodGroupEditor({
  bloodGroup,
  currentStatus,
  currentUnits,
  onUpdate,
  updating,
}) {
  const [status, setStatus] = useState(currentStatus);
  const [units, setUnits] = useState(currentUnits);

  const handleUpdate = () => {
    onUpdate(bloodGroup, status, units);
  };

  const hasChanges = status !== currentStatus || units !== currentUnits;

  return (
    <div className="border border-gray-200 rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-bold text-gray-900">{bloodGroup}</h3>
        <button
          onClick={handleUpdate}
          disabled={!hasChanges || updating}
          className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-red-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {updating ? "Updating..." : "Update"}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-red-500 focus:outline-none text-sm"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt.charAt(0).toUpperCase() + opt.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            Units
          </label>
          <input
            type="number"
            value={units}
            onChange={(e) => setUnits(e.target.value)}
            min="0"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-red-500 focus:outline-none text-sm"
          />
        </div>
      </div>
    </div>
  );
}
