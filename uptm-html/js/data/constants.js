const SPACE_ICONS = { 'Food & Beverage': '🍽️', 'Retail': '🛍️', 'Services': '🎪', 'Other': '🏪' };

const AV_COLORS  = ['#1a3a6b','#2563eb','#16a34a','#d97706','#dc2626','#7c3aed'];
const CAT_COLORS = { Food: '#2563eb', Drinks: '#0891b2', Snacks: '#d97706', Others: '#7c3aed' };

/* ── Global state (populated from backend) ── */
let spaces   = [];   // loaded from api/spaces.php
let bookings = [];   // loaded from api/bookings.php (admin dashboard use)
let products = [];   // loaded from api/products.php

let currentUser        = null;
let currentTab         = 'dashboard';
let cart               = [];
let posSubTab          = 'sell';
let posCategory        = 'All';
let activePosBookingId = null;
