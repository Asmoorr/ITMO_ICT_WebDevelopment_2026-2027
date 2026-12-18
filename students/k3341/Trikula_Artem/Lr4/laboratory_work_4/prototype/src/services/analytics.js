import { get, resource } from './api'
export function analyticsSeed(flights, companies, routes, now) {
  const models = [
    {
      model_id: 1,
      manufacturer: 'Embraer',
      model_name: '190',
      nominal_capacity: 92,
      cruise_speed: 829,
    },
    {
      model_id: 2,
      manufacturer: 'Airbus',
      model_name: 'A320',
      nominal_capacity: 180,
      cruise_speed: 840,
    },
    {
      model_id: 3,
      manufacturer: 'Boeing',
      model_name: '737-800',
      nominal_capacity: 189,
      cruise_speed: 842,
    },
  ]
  const aircraft = flights.map((f, i) => {
    const model = i % 3 === 0 ? models[0] : i % 3 === 1 ? models[1] : models[2]
    const a = {
      ...f.aircraft,
      model: model.manufacturer + ' ' + model.model_name,
      model_id: model.model_id,
      capacity: f.seats.length || 92,
      company_id: (i % 5) + 1,
    }
    f.aircraft = a
    return a
  })
  // Separate inventory of background paid tickets, independent of seat availability.
  const background = flights.map((f, i) => ({
    flight_number: f.flight_number,
    paid_count: Math.min(
      f.aircraft.capacity,
      Math.floor(
        f.aircraft.capacity *
          (i === 12 ? 0.62 : i % 4 === 0 ? 0.8 : i % 4 === 1 ? 0.55 : 0.32),
      ),
    ),
  }))
  // Two historical flights on route 0 already exist; ensure a tied pair on that route.
  const historical = flights.filter((f) => f.actual_departure)
  historical[0].route = routes[0]
  historical[0].aircraft.model_id = 2
  historical[0].aircraft.model = 'Airbus A320'
  aircraft.push({
    number: 'RA-73999',
    model: null,
    model_id: null,
    company_id: 1,
    capacity: 92,
  })
  const repairs = [
    {
      aircraft_id: aircraft[0].number,
      started_at: now - 86400000,
      finished_at: null,
    },
    {
      aircraft_id: aircraft[1].number,
      started_at: now - 86400000,
      finished_at: now - 1000,
    },
  ]
  const employments = companies.flatMap((_, i) =>
    Array.from({ length: 12 + i * 4 }, (_, j) => ({
      company_id: i + 1,
      employee_id: i * 100 + j,
      started_at: now - 86400000 * 20,
      finished_at: j === 0 ? now - 86400000 : null,
    })),
  )
  return {
    routes,
    companies: [...companies, 'Резервная авиакомпания'].map((name, i) => ({
      id: i + 1,
      name,
    })),
    models,
    aircraft,
    background,
    repairs,
    employments,
  }
}
export const belowLoad = (_, percent) => get('analytics/routes/below-load/', { params: { percent } })
export async function mostFlown(_, id) {
  const result = await get(resource('analytics/routes', id) + 'most-flown-models/')
  return { ...result, models: result.models.map(m => ({ ...m, model_name: m.model })) }
}
export const repairCount = () => get('analytics/aircraft-under-repair/')
export const companyFleet = (_, id) => get(resource('reports/companies', id) + 'fleet/')
export const employeeCount = (_, id) => get(resource('analytics/companies', id) + 'active-employees/')
