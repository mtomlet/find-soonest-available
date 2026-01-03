/**
 * Find Soonest Available - TESTBED
 *
 * Hard-coded function that scans ALL barbers for the soonest available slot
 * from current time to 3 days out. NO INPUT REQUIRED from the agent.
 *
 * Location: Meevo Dev Testbed (Location 5)
 *
 * Endpoint: POST /find-soonest
 *
 * Request Body: NONE REQUIRED (all parameters are hard-coded)
 *
 * Response:
 * {
 *   "success": true,
 *   "found": true,
 *   "earliest_slot": { datetime, employee_name, employee_id },
 *   "all_openings": [...up to 20 slots...],
 *   "date_range": { start, end }
 * }
 */

const express = require('express');
const axios = require('axios');

const app = express();
app.use(express.json());

// TESTBED Meevo API Configuration
const CONFIG = {
  AUTH_URL: 'https://d18devmarketplace.meevodev.com/oauth2/token',
  API_URL: 'https://d18devpub.meevodev.com/publicapi/v1',
  API_URL_V2: 'https://d18devpub.meevodev.com/publicapi/v2',
  CLIENT_ID: 'a7139b22-775f-4938-8ecb-54aa23a1948d',
  CLIENT_SECRET: 'b566556f-e65d-47dd-a27d-dd1060d9fe2d',
  TENANT_ID: '4',
  LOCATION_ID: '5'
};

// HARD-CODED: Default service (Men's Haircut in testbed)
const DEFAULT_SERVICE_ID = '480b1fd6-1c42-4c8a-add3-a7600102a9b1';

// TESTBED All stylists at Location 5
const ALL_STYLISTS = [
  { id: '3e38f033-93df-4a91-8ac9-a762011f154a', name: 'Chelsea Galaida' },
  { id: '7a13740e-5db6-4d9d-b02e-a7e100f59e0f', name: 'Johns Harms' },
  { id: '0cb553cf-eff1-4f87-aab2-a929011bc12b', name: 'Andrew Clarke' },
  { id: '4a12f00f-9c7a-409f-85e2-a9d20142260b', name: 'Dan Stub' },
  { id: '4e749058-da8d-498b-9ec9-a9f30167fce6', name: 'Shelly Steimann' },
  { id: '3a1b034d-4fc2-4e38-a80a-a9f301683acd', name: 'Sara Smith' },
  { id: '683221cd-77cf-4040-bea9-a9f3016867e2', name: 'Tanyaa Reecee' },
  { id: 'de56725d-c8a6-4f86-b3de-aab600cc46d5', name: 'Terry Chan' },
  { id: '1d1e411c-8870-46d9-96f0-ac7201716703', name: 'Jack Sprat' },
  { id: '0a6dba8d-ca4a-4a3f-8b4f-ad7301061bb5', name: 'Josey Church' },
  { id: 'a8276ed4-10ee-43bf-99e9-afab01565fe0', name: 'Foo Bar' },
  { id: '84d1676f-4c2c-4df4-916b-affe00d22563', name: 'Gaurangi Truelark' },
  { id: '99560357-f65c-4b7d-83f0-afff00e24dfa', name: 'Gaurangi Agrawal' },
  { id: '089a6c20-4547-400a-987d-b34e00c2b370', name: 'John Doe' },
  { id: '343b4b30-64f2-4662-8724-b35600f77994', name: 'Michelle Capacity' },
  { id: '79ac6192-5885-4c7b-b94f-b35600f833d9', name: 'Holley Capacity' },
  { id: 'ff7a34a4-f746-4728-b6c2-b356011032eb', name: 'Capacity Engineer' },
  { id: 'b9331063-667a-47be-9c61-b35601298bf4', name: 'Mike Capacity' },
  { id: '93f41bbc-0f79-4ce6-9f0c-b3a401123f3d', name: 'Mark Tomlet' }
];

let cachedToken = null;
let tokenExpiry = null;

async function getMeevoToken() {
  if (cachedToken && tokenExpiry && Date.now() < tokenExpiry - (5 * 60 * 1000)) {
    return cachedToken;
  }

  console.log('TESTBED: Getting fresh token...');
  const response = await axios.post(CONFIG.AUTH_URL, {
    client_id: CONFIG.CLIENT_ID,
    client_secret: CONFIG.CLIENT_SECRET
  });

  cachedToken = response.data.access_token;
  tokenExpiry = Date.now() + (response.data.expires_in * 1000);
  return cachedToken;
}

app.post('/find-soonest', async (req, res) => {
  // HARD-CODED: Always scan from NOW to 3 days out
  const today = new Date();
  const threeDaysLater = new Date();
  threeDaysLater.setDate(today.getDate() + 3);

  const startDate = today.toISOString().split('T')[0];
  const endDate = threeDaysLater.toISOString().split('T')[0];

  // HARD-CODED: Default service (haircut)
  const serviceId = DEFAULT_SERVICE_ID;

  console.log(`TESTBED: Scanning all ${ALL_STYLISTS.length} barbers for soonest availability...`);
  console.log(`Date range: ${startDate} to ${endDate} (hard-coded 3 days)`);
  console.log(`Service: ${serviceId} (hard-coded)`);

  try {
    const token = await getMeevoToken();

    const scanPromises = ALL_STYLISTS.map(async (stylist) => {
      const scanRequest = {
        LocationId: parseInt(CONFIG.LOCATION_ID),
        TenantId: parseInt(CONFIG.TENANT_ID),
        ScanDateType: 1,
        StartDate: startDate,
        EndDate: endDate,
        ScanTimeType: 1,
        StartTime: '00:00',
        EndTime: '23:59',
        ScanServices: [{
          ServiceId: serviceId,
          EmployeeIds: [stylist.id]
        }]
      };

      try {
        const response = await axios.post(
          `${CONFIG.API_URL_V2}/scan/openings?TenantId=${CONFIG.TENANT_ID}&LocationId=${CONFIG.LOCATION_ID}`,
          scanRequest,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        );

        const rawData = response.data?.data || [];
        return rawData.flatMap(item =>
          (item.serviceOpenings || []).map(slot => ({
            startTime: slot.startTime,
            endTime: slot.endTime,
            date: slot.date,
            employee_id: stylist.id,
            employee_name: stylist.name,
            serviceId: slot.serviceId,
            serviceName: slot.serviceName,
            price: slot.employeePrice
          }))
        );

      } catch (error) {
        console.error(`TESTBED: Error scanning ${stylist.name}:`, error.message);
        return [];
      }
    });

    const allResults = await Promise.all(scanPromises);
    const allOpenings = allResults.flat();

    if (allOpenings.length === 0) {
      return res.json({
        success: true,
        found: false,
        message: 'No availability found across any barbers in the next 3 days',
        date_range: { start: startDate, end: endDate },
        barbers_scanned: ALL_STYLISTS.length
      });
    }

    allOpenings.sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
    const earliest = allOpenings[0];

    console.log(`TESTBED: Found ${allOpenings.length} total openings`);
    console.log(`Earliest: ${earliest.startTime} with ${earliest.employee_name}`);

    return res.json({
      success: true,
      found: true,
      earliest_slot: {
        datetime: earliest.startTime,
        end_time: earliest.endTime,
        employee_id: earliest.employee_id,
        employee_name: earliest.employee_name,
        service_id: serviceId
      },
      total_openings_found: allOpenings.length,
      barbers_scanned: ALL_STYLISTS.length,
      date_range: { start: startDate, end: endDate },
      all_openings: allOpenings.slice(0, 20),
      message: `Next available: ${earliest.startTime} with ${earliest.employee_name}`
    });

  } catch (error) {
    console.error('TESTBED Error:', error);
    return res.json({
      success: false,
      error: error.message
    });
  }
});

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    environment: 'TESTBED',
    location: 'Meevo Dev Location 5',
    service: 'Find Soonest Available',
    description: 'Hard-coded: scans all barbers, now to 3 days out, no input required',
    stylists_count: ALL_STYLISTS.length
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`TESTBED Find Soonest Available listening on port ${PORT}`);
  console.log(`Scanning ${ALL_STYLISTS.length} barbers at Location 5`);
  console.log(`Hard-coded: NOW to 3 days out, default service: Men's Haircut`);
});
