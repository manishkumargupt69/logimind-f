import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-cn-tracking-ui',
  imports: [CommonModule, FormsModule],
  templateUrl: './cn-tracking-ui.component.html',
  styleUrl: './cn-tracking-ui.component.scss'
})
export class CnTrackingUiComponent {

  trackingData = cnTrackingData;

  trackingTabs: { key: TrackingTab; label: string; icon: string }[] = [
    { key: 'overview', label: 'Overview', icon: 'pi pi-home' },
    { key: 'journey', label: 'Journey', icon: 'pi pi-map' },
    { key: 'articles', label: 'Articles', icon: 'pi pi-box' },
    { key: 'documents', label: 'Documents', icon: 'pi pi-file' },
    { key: 'support', label: 'Support', icon: 'pi pi-headphones' }
  ];

  activeTab: TrackingTab = 'overview';

  articleSearch = '';

  documents: any[] = [];

  setActiveTab(tab: TrackingTab): void {
    this.activeTab = tab;
  }
}

type TrackingTab = | 'overview' | 'journey' | 'articles' | 'documents' | 'support';

export const cnTrackingData = {
  cn: {
    cnNumber: 'CN02090001T-S1',
    cnType: 'HHG',
    status: 'In Transit',
    customer: 'AMAZON PAPYRUS CHEMICALS PVT. LTD.',
    customerCode: 'C6774',
    bookingDate: '03 Sep 2026, 01:14 PM',
    service: 'PTL Transportation',
  },

  route: {
    bookingBranch: {
      name: 'Delhi',
      type: 'Booking Branch',
    },

    currentLocation: {
      name: 'Jaipur Hub',
      type: 'Transit Hub',
    },

    destinationBranch: {
      name: 'Mumbai',
      type: 'Delivery Branch',
    },

    totalDistance: '1,420 KM',
    journeyProgress: 68,
    progressLabel: '68% of route completed',
  },

  shipment: {
    totalPackages: 2,
    totalWeight: 0.6,
    weightUom: 'KG',
    totalVolume: 24,
    articleCount: 2,
  },

  delivery: {
    rdd: '08 Sep 2026, 12:36 PM',
    edd: '08 Sep 2026, 12:36 PM',
    podStatus: 'Pending',
  },

  currentMovement: {
    tripNumber: 'TRP-1021',
    status: 'In Transit',

    vehicle: {
      number: 'HR55AB1234',
      type: 'Truck',
    },

    deliveryExecutive: {
      name: 'Rajesh Kumar',
      contact: '+91 9876543210',
    },

    currentLocation: 'Delhi Hub',
    nextDestination: 'New Delhi GPO',
    eta: '04 Sep 2026, 10:30 AM',
    lastUpdated: '04 Sep 2026, 02:15 AM',
  },

  journey: [
    {
      id: 1,
      title: 'CN Confirmed',
      location: 'Delhi',
      dateTime: '03 Sep 2026, 01:14 PM',
      status: 'completed',
      description: 'Consignment has been confirmed',
    },
    {
      id: 2,
      title: 'Shipment Received',
      location: 'Delhi Branch',
      dateTime: '03 Sep 2026, 03:20 PM',
      status: 'completed',
      description: 'Shipment received at booking branch',
    },
    {
      id: 3,
      title: 'Loaded for Transit',
      location: 'Delhi',
      dateTime: '03 Sep 2026, 05:45 PM',
      status: 'completed',
      description: 'Shipment loaded for transportation',
    },
    {
      id: 4,
      title: 'Departed from Delhi',
      location: 'Delhi',
      dateTime: '03 Sep 2026, 06:05 PM',
      status: 'completed',
      description: 'Shipment departed from origin',
    },
    {
      id: 5,
      title: 'Reached Jaipur Hub',
      location: 'Jaipur',
      dateTime: '04 Sep 2026, 08:30 AM',
      status: 'completed',
      description: 'Shipment reached transit hub',
    },
    {
      id: 6,
      title: 'In Transit to Mumbai',
      location: 'Jaipur',
      dateTime: '05 Sep 2026, 06:15 AM',
      status: 'current',
      description: 'Shipment is currently moving towards Mumbai',
    },
    {
      id: 7,
      title: 'Reached Mumbai Hub',
      location: 'Mumbai',
      dateTime: null,
      status: 'upcoming',
      description: 'Shipment expected at Mumbai Hub',
    },
    {
      id: 8,
      title: 'Out for Delivery',
      location: 'Mumbai',
      dateTime: null,
      status: 'upcoming',
      description: 'Shipment will be out for final delivery',
    },
    {
      id: 9,
      title: 'Delivered',
      location: 'Mumbai',
      dateTime: null,
      status: 'upcoming',
      description: 'Shipment delivered to consignee',
    },
  ],

  articles: [
    {
      articleNumber: 'ART-001',
      description: 'Household Goods',
      packageType: 'Box',
      quantity: 1,
      weight: 0.3,
      weightUom: 'KG',
      status: 'In Transit',
    },
    {
      articleNumber: 'ART-002',
      description: 'Household Goods',
      packageType: 'Box',
      quantity: 1,
      weight: 0.3,
      weightUom: 'KG',
      status: 'In Transit',
    },
  ],

  documents: [
    {
      id: 1,
      name: 'Consignment Note',
      type: 'CN',
      documentNumber: 'CN02090001T-S1',
      status: 'Available',
      date: '03 Sep 2026',
    },
    {
      id: 2,
      name: 'Invoice',
      type: 'Invoice',
      documentNumber: 'INV-2026-00981',
      status: 'Available',
      date: '03 Sep 2026',
    },
    {
      id: 3,
      name: 'Transport Document',
      type: 'Transport',
      documentNumber: 'TRP-1021',
      status: 'Available',
      date: '03 Sep 2026',
    },
  ],

  support: {
    contactName: 'Logimind Support',
    phone: '+91 1800 123 4567',
    email: 'support@logimind.com',

    options: [
      {
        type: 'Call Support',
        available: true,
      },
      {
        type: 'Report an Issue',
        available: true,
      },
      {
        type: 'Delivery Assistance',
        available: true,
      },
    ],
  },

  lastUpdated: '05 Sep 2026, 10:42 AM',
};