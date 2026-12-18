from datetime import timedelta

from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction
from django.utils import timezone

from airport import models


class Command(BaseCommand):
    help = 'Add future flights and an empty pending order to the LR3 demonstration database'

    @transaction.atomic
    def handle(self, *args, **options):
        if connection.vendor != 'postgresql' or connection.settings_dict['NAME'] != 'lr3_airport_demo':
            raise CommandError('Use the dedicated lr3_airport_demo database.')
        route = models.Route.objects.filter(origin__name='Пулково', destination__name='Шереметьево').first()
        aircraft = models.Aircraft.objects.filter(tail_number='DEMO-RA-101').first()
        office = models.TicketOffice.objects.filter(office_number='DEMO-01', status='open').first()
        if not (route and aircraft and office):
            raise CommandError('Prepare the original LR3 demonstration data first.')
        with connection.cursor() as cursor:
            cursor.execute('SELECT pg_advisory_xact_lock(%s)', [460_001])
        now = timezone.now()
        # A dated number permits a fresh daily scenario without changing sold seats.
        for suffix, hours in [('101', 24), ('102', 30)]:
            number = f'DEMO-{now:%y%m%d}-{suffix}'
            departure = now + timedelta(hours=hours)
            flight, _ = models.Flight.objects.get_or_create(
                flight_number=number,
                defaults=dict(route=route, aircraft=aircraft, company=aircraft.company,
                              planned_departure=departure, planned_arrival=departure + timedelta(hours=2),
                              status='planned'),
            )
            for row in range(1, 4):
                for letter in 'ABC':
                    label = f'{row}{letter}'
                    models.FlightSeat.objects.get_or_create(
                        flight=flight, label=label,
                        defaults=dict(row=row, seat_class='economy', base_price='3200.00',
                                      status='blocked' if label == '3C' else 'available'),
                    )
            self.stdout.write(number)
        models.BookingOrder.objects.get_or_create(
            office=office, booked_at=now.replace(hour=0, minute=0, second=0, microsecond=0),
            defaults=dict(payment_status='pending', services_cost='0.00'),
        )
