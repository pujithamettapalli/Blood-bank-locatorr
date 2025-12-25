"use client";

import { useState, useEffect } from "react";
import {
  MapPin,
  Phone,
  Clock,
  AlertCircle,
  Bell,
  Droplet,
  Navigation,
  User,
  Calendar,
} from "lucide-react";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function HomePage() {
  const [bloodBanks, setBloodBanks] = useState([]);
  const [emergencyRequests, setEmergencyRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [donors, setDonors] = useState([]); // add donors state
  const [selectedBloodGroup, setSelectedBloodGroup] = useState("");
  const [userLocation, setUserLocation] = useState(null);
  const [searchCity, setSearchCity] = useState("Mumbai");
  const [loading, setLoading] = useState(true);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unavailableAlert, setUnavailableAlert] = useState(null);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [searchCity, selectedBloodGroup]);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.error("Location error:", error);
        },
      );
    }
  }, []);

  const fetchData = async () => {
    try {
      const params = new URLSearchParams();
      if (searchCity) params.append("city", searchCity);
      if (selectedBloodGroup) params.append("bloodGroup", selectedBloodGroup);
      if (userLocation) {
        params.append("lat", userLocation.lat);
        params.append("lng", userLocation.lng);
      }

      const [banksRes, emergencyRes, notifRes, donorsRes] = await Promise.all([
        fetch(`/api/blood-banks?${params}`),
        fetch("/api/emergency-requests"),
        fetch("/api/notifications"),
        fetch(`/api/donor-availability?${params}`),
      ]);

      if (!banksRes.ok || !emergencyRes.ok || !notifRes.ok || !donorsRes.ok) {
        throw new Error("Failed to fetch data");
      }

      const banksData = await banksRes.json();
      const emergencyData = await emergencyRes.json();
      const notifData = await notifRes.json();
      const donorsData = await donorsRes.json();

      setBloodBanks(banksData.bloodBanks || []);
      setEmergencyRequests(emergencyData.requests || []);
      setNotifications(notifData.notifications || []);
      setDonors(donorsData.donors || []);

      if (selectedBloodGroup && banksData.bloodBanks) {
        const hasAvailable = banksData.bloodBanks.some((bank) =>
          bank.availability?.some(
            (a) =>
              a.blood_group === selectedBloodGroup && a.status === "available",
          ),
        );

        if (!hasAvailable && banksData.bloodBanks.length > 0) {
          setUnavailableAlert({
            bloodGroup: selectedBloodGroup,
            location: searchCity,
          });
        } else {
          setUnavailableAlert(null);
        }
      }

      setLoading(false);
    } catch (error) {
      console.error("Error fetching data:", error);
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

  const getEmergencyColor = (level) => {
    switch (level) {
      case "critical":
        return "bg-red-600";
      case "urgent":
        return "bg-orange-500";
      case "moderate":
        return "bg-yellow-500";
      default:
        return "bg-gray-500";
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-red-600 text-white shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-3">
              <Droplet size={32} fill="white" />
              <h1 className="text-2xl sm:text-3xl font-bold">
                Blood Bank Locator
              </h1>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative bg-white text-red-600 px-4 py-2 rounded-lg font-semibold hover:bg-red-50 transition flex items-center gap-2"
              >
                <Bell size={20} />
                Notifications
                {unreadCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-yellow-400 text-red-900 text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              <a
                href="/emergency-request"
                className="bg-yellow-400 text-red-900 px-4 py-2 rounded-lg font-bold hover:bg-yellow-300 transition flex items-center gap-2"
              >
                <AlertCircle size={20} />
                Emergency Request
              </a>
            </div>
          </div>
        </div>
      </header>

      {showNotifications && (
        <div className="fixed top-20 right-4 w-96 max-h-96 bg-white rounded-lg shadow-2xl border-2 border-red-200 z-50 overflow-hidden">
          <div className="bg-red-600 text-white px-4 py-3 font-bold flex justify-between items-center">
            <span>Notifications</span>
            <button
              onClick={() => setShowNotifications(false)}
              className="text-2xl"
            >
              &times;
            </button>
          </div>
          <div className="overflow-y-auto max-h-80">
            {notifications.length === 0 ? (
              <p className="p-4 text-gray-500 text-center">No notifications</p>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`p-4 border-b ${!notif.is_read ? "bg-red-50" : "bg-white"}`}
                >
                  <div className="flex items-start gap-2">
                    <Bell size={16} className="text-red-600 mt-1" />
                    <div className="flex-1">
                      <h4 className="font-bold text-sm">{notif.title}</h4>
                      <p className="text-sm text-gray-700">{notif.message}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(notif.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {unavailableAlert && (
        <div className="bg-red-600 text-white py-4 px-4 shadow-lg">
          <div className="max-w-7xl mx-auto flex items-center gap-3">
            <AlertCircle size={24} />
            <div>
              <p className="font-bold text-lg">
                Blood Group {unavailableAlert.bloodGroup} Not Available
              </p>
              <p className="text-sm">
                This blood group is currently unavailable in{" "}
                {unavailableAlert.location}. Please check emergency requests or
                contact blood banks directly.
              </p>
            </div>
          </div>
        </div>
      )}

      {emergencyRequests.length > 0 && (
        <div className="bg-gradient-to-r from-red-50 to-orange-50 border-l-4 border-red-600 py-6 px-4 shadow-md">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-2xl font-bold text-red-900 mb-4 flex items-center gap-2">
              <AlertCircle size={28} className="animate-pulse" />
              Emergency Blood Requests
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {emergencyRequests.map((req) => (
                <div
                  key={req.id}
                  className="bg-white rounded-lg p-4 shadow-md border-2 border-red-300"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <span className="text-3xl font-bold text-red-600">
                        {req.blood_group}
                      </span>
                      <span
                        className={`ml-3 px-3 py-1 rounded-full text-white text-xs font-bold ${getEmergencyColor(req.emergency_level)}`}
                      >
                        {req.emergency_level.toUpperCase()}
                      </span>
                    </div>
                    <span className="text-xs text-gray-500">
                      {new Date(req.created_at).toLocaleString()}
                    </span>
                  </div>
                  <h3 className="font-bold text-lg">{req.hospital_name}</h3>
                  <p className="text-gray-700 flex items-center gap-2 mt-1">
                    <MapPin size={16} />
                    {req.location}, {req.city}
                  </p>
                  <p className="text-gray-700 flex items-center gap-2 mt-1">
                    <Phone size={16} />
                    {req.contact_number}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="bg-white shadow-md py-6 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                City
              </label>
              <input
                type="text"
                value={searchCity}
                onChange={(e) => setSearchCity(e.target.value)}
                placeholder="Enter city name"
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-red-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Blood Group
              </label>
              <select
                value={selectedBloodGroup}
                onChange={(e) => setSelectedBloodGroup(e.target.value)}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-red-500 focus:outline-none"
              >
                <option value="">All Blood Groups</option>
                {BLOOD_GROUPS.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <a
                href="/donor-registration"
                className="w-full bg-green-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-green-700 transition text-center"
              >
                Register as Donor
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          Nearby Blood Banks {selectedBloodGroup && `- ${selectedBloodGroup}`}
        </h2>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-red-600 border-t-transparent"></div>
            <p className="mt-4 text-gray-600">Loading blood banks...</p>
          </div>
        ) : bloodBanks.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <AlertCircle size={48} className="mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600 text-lg">
              No blood banks found in this area
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {bloodBanks.map((bank) => (
              <div
                key={bank.id}
                className="bg-white rounded-lg shadow-md hover:shadow-xl transition p-6 border border-gray-200"
              >
                <div className="flex flex-col lg:flex-row justify-between gap-6">
                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">
                          {bank.name}
                        </h3>
                        {bank.distance && (
                          <p className="text-sm text-red-600 font-semibold flex items-center gap-1 mt-1">
                            <Navigation size={14} />
                            {bank.distance.toFixed(1)} km away
                          </p>
                        )}
                      </div>
                      <a
                        href={`/blood-bank/${bank.id}`}
                        className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-red-700 transition"
                      >
                        View Details
                      </a>
                    </div>
                    <div className="space-y-2 text-gray-700">
                      <p className="flex items-start gap-2">
                        <MapPin size={18} className="mt-0.5 flex-shrink-0" />
                        <span>
                          {bank.address}, {bank.city}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Phone size={18} />
                        {bank.phone}
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock size={18} />
                        {bank.operating_hours}
                      </p>
                    </div>
                  </div>

                  <div className="lg:w-96">
                    <h4 className="font-bold text-gray-900 mb-3">
                      Blood Availability
                    </h4>
                    <div className="grid grid-cols-4 gap-2">
                      {BLOOD_GROUPS.map((group) => {
                        const availability = bank.availability?.find(
                          (a) => a.blood_group === group,
                        );
                        const status = availability?.status || "unavailable";
                        const units = availability?.units_available || 0;

                        return (
                          <div
                            key={group}
                            className={`border-2 rounded-lg p-2 text-center ${getStatusColor(status)}`}
                          >
                            <div className="font-bold text-lg">{group}</div>
                            <div className="text-xs font-semibold mt-1">
                              {status === "available"
                                ? `${units} units`
                                : status}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {bank.availability?.[0]?.last_updated && (
                      <p className="text-xs text-gray-500 mt-2 text-right">
                        Updated:{" "}
                        {new Date(
                          bank.availability[0].last_updated,
                        ).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Available Donors Section */}
      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <User size={28} className="text-green-600" />
          Available Donors {selectedBloodGroup && `- ${selectedBloodGroup}`}
        </h2>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-green-600 border-t-transparent"></div>
            <p className="mt-4 text-gray-600">Loading donors...</p>
          </div>
        ) : donors.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <User size={48} className="mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600 text-lg">
              No donors available in this area
            </p>
            <p className="text-gray-500 text-sm mt-2">
              Be the first to register as a donor!
            </p>
            <a
              href="/donor-registration"
              className="inline-block mt-4 bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700 transition"
            >
              Register as Donor
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {donors.map((donor) => {
              // Check if donor registered within last 24 hours
              const isNew =
                new Date() - new Date(donor.created_at) < 24 * 60 * 60 * 1000;

              return (
                <div
                  key={donor.id}
                  className="bg-white rounded-lg shadow-md hover:shadow-lg transition p-5 border border-gray-200 relative"
                >
                  {isNew && (
                    <div className="absolute -top-2 -right-2 bg-yellow-400 text-red-900 text-xs font-bold px-3 py-1 rounded-full shadow-lg">
                      NEW
                    </div>
                  )}
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                        <User size={24} className="text-green-600" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900">
                          {donor.donor_name}
                        </h3>
                        <p className="text-sm text-gray-600">{donor.city}</p>
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {donor.blood_group}
                      </div>
                      <div className="text-xs text-green-600 font-semibold">
                        Available
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 mt-4">
                    <div className="flex items-center gap-2 text-gray-700">
                      <Phone size={16} className="flex-shrink-0" />
                      <a
                        href={`tel:${donor.contact_number}`}
                        className="text-sm hover:text-green-600 hover:underline"
                      >
                        {donor.contact_number}
                      </a>
                    </div>
                    {donor.last_donation_date && (
                      <div className="flex items-center gap-2 text-gray-600 text-xs">
                        <Clock size={14} className="flex-shrink-0" />
                        Last donated:{" "}
                        {new Date(
                          donor.last_donation_date,
                        ).toLocaleDateString()}
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-gray-500 text-xs">
                      <Calendar size={14} className="flex-shrink-0" />
                      Registered:{" "}
                      {new Date(donor.created_at).toLocaleDateString()}
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <a
                      href={`tel:${donor.contact_number}`}
                      className="w-full bg-green-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-green-700 transition text-center block text-sm"
                    >
                      Contact Donor
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {donors.length > 0 && (
          <div className="mt-6 p-4 bg-green-50 border-l-4 border-green-400 rounded">
            <p className="text-sm text-green-800">
              <strong>Tip:</strong> Contact donors directly to check current
              availability. Remember to thank them for their willingness to
              donate!
            </p>
          </div>
        )}
      </div>

      <div className="bg-red-600 text-white py-8 px-4 mt-12">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
          <a
            href="/emergency-request"
            className="bg-white text-red-600 rounded-lg p-6 hover:bg-red-50 transition"
          >
            <AlertCircle size={48} className="mx-auto mb-3" />
            <h3 className="font-bold text-lg">Emergency Request</h3>
            <p className="text-sm mt-2">Submit urgent blood requirement</p>
          </a>
          <a
            href="/donor-registration"
            className="bg-white text-red-600 rounded-lg p-6 hover:bg-red-50 transition"
          >
            <Droplet size={48} className="mx-auto mb-3" />
            <h3 className="font-bold text-lg">Become a Donor</h3>
            <p className="text-sm mt-2">Register your availability</p>
          </a>
          <a
            href="/admin"
            className="bg-white text-red-600 rounded-lg p-6 hover:bg-red-50 transition"
          >
            <Clock size={48} className="mx-auto mb-3" />
            <h3 className="font-bold text-lg">Admin Dashboard</h3>
            <p className="text-sm mt-2">Update blood availability</p>
          </a>
        </div>
      </div>
    </div>
  );
}
