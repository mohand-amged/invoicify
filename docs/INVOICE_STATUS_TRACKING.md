# Invoice Status Tracking

This document provides comprehensive documentation for the Invoice Status Tracking feature in the Invoify backend.

## Overview

The Invoice Status Tracking system provides a robust way to manage and track the lifecycle of invoices through various statuses. It includes:

- **Status Management**: Define and manage different invoice statuses
- **Transition Validation**: Ensure only valid status transitions are allowed
- **Status History**: Maintain a complete audit trail of status changes
- **Role-Based Access Control**: Control who can perform status updates
- **Overdue Processing**: Automatically mark overdue invoices

## Available Statuses

The system supports the following invoice statuses:

| Status | Display Name | Description |
|--------|--------------|-------------|
| `draft` | Draft | Initial state for new invoices |
| `sent` | Sent | Invoice has been sent to the client |
| `viewed` | Viewed | Client has viewed the invoice |
| `paid` | Paid | Invoice has been paid |
| `overdue` | Overdue | Payment is past due |
| `partially_paid` | Partially Paid | Partial payment received |
| `cancelled` | Cancelled | Invoice has been cancelled |

## API Endpoints

### Get Available Statuses

Retrieve all available invoice statuses with their display information.

```http
GET /api/invoices/statuses
```

**Response**
```json
{
  "success": true,
  "data": [
    {
      "value": "draft",
      "label": "Draft",
      "color": "#6b7280"
    },
    {
      "value": "sent",
      "label": "Sent",
      "color": "#3b82f6"
    },
    // ... other statuses
  ]
}
```

### Update Invoice Status

Update the status of an invoice.

```http
PUT /api/invoices/{invoiceId}/status
```

**Request Body**
```json
{
  "status": "sent",
  "notes": "Sent to client via email"
}
```

**Response**
```json
{
  "success": true,
  "data": {
    "invoiceId": "507f1f77bcf86cd799439011",
    "previousStatus": "draft",
    "newStatus": "sent",
    "timestamp": "2023-01-01T12:00:00Z",
    "notes": "Sent to client via email",
    "nextValidStatuses": [
      {
        "value": "viewed",
        "label": "Viewed",
        "color": "#8b5cf6"
      },
      {
        "value": "paid",
        "label": "Paid",
        "color": "#10b981"
      },
      {
        "value": "overdue",
        "label": "Overdue",
        "color": "#ef4444"
      }
    ]
  }
}
```

### Get Status History

Retrieve the complete status history of an invoice.

```http
GET /api/invoices/{invoiceId}/status/history
```

**Response**
```json
{
  "success": true,
  "data": {
    "currentStatus": "sent",
    "history": [
      {
        "id": "507f1f77bcf86cd799439012",
        "status": "sent",
        "displayName": "Sent",
        "color": "#3b82f6",
        "timestamp": "2023-01-01T12:00:00Z",
        "changedBy": {
          "id": "507f1f77bcf86cd799439013",
          "name": "John Doe",
          "email": "john@example.com"
        },
        "notes": "Sent to client via email"
      },
      {
        "id": "507f1f77bcf86cd799439011",
        "status": "draft",
        "displayName": "Draft",
        "color": "#6b7280",
        "timestamp": "2023-01-01T11:30:00Z",
        "changedBy": {
          "id": "507f1f77bcf86cd799439013",
          "name": "John Doe",
          "email": "john@example.com"
        },
        "notes": "Initial draft"
      }
    ]
  }
}
```

### Get Next Valid Statuses

Get all valid next statuses for an invoice based on its current status.

```http
GET /api/invoices/{invoiceId}/status/next
```

**Response**
```json
{
  "success": true,
  "data": {
    "currentStatus": "sent",
    "nextStatuses": [
      {
        "value": "viewed",
        "label": "Viewed",
        "color": "#8b5cf6"
      },
      {
        "value": "paid",
        "label": "Paid",
        "color": "#10b981"
      },
      {
        "value": "overdue",
        "label": "Overdue",
        "color": "#ef4444"
      }
    ]
  }
}
```

## Status Transitions

Valid status transitions are as follows:

- `draft` → `sent`, `cancelled`
- `sent` → `viewed`, `paid`, `overdue`, `cancelled`
- `viewed` → `paid`, `overdue`, `cancelled`
- `paid` → `refunded`
- `overdue` → `paid`, `partially_paid`
- `partially_paid` → `paid`

## Implementation Details

### Database Schema

The Invoice model includes a `status` field and a `statusHistory` array:

```javascript
{
  // ... other invoice fields
  status: {
    type: String,
    enum: ['draft', 'sent', 'viewed', 'paid', 'overdue', 'partially_paid', 'cancelled', 'refunded'],
    default: 'draft',
    index: true
  },
  statusHistory: [{
    status: {
      type: String,
      required: true
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    notes: String
  }],
  dueDate: {
    type: Date,
    required: true
  }
  // ... other invoice fields
}
```

### Processing Overdue Invoices

To automatically process overdue invoices, set up a scheduled job to run the following script:

```bash
node scripts/processOverdueInvoices.js
```

This can be scheduled using cron or a similar job scheduler to run daily.

## Error Handling

The API returns appropriate HTTP status codes and error messages:

- `400 Bad Request`: Invalid status transition or missing required fields
- `401 Unauthorized`: Authentication required
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Invoice not found
- `500 Internal Server Error`: Server error

## Testing

Run the test suite with:

```bash
npm test
```

Test files:
- `tests/invoiceStatus.service.test.js`: Unit tests for the status service
- `tests/integration/invoiceStatus.routes.test.js`: Integration tests for the API endpoints

## Dependencies

- `express-validator`: Request validation
- `winston`: Logging
- `mongoose`: MongoDB ODM
- `redis`: Caching (optional)

## Security Considerations

- All endpoints require authentication
- Status transitions are validated on the server
- Sensitive operations are logged
- Rate limiting is applied to all API endpoints
