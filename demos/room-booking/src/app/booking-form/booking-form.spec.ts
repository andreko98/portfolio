import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { BookingForm } from './booking-form';

describe('BookingForm prefill', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BookingForm],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('applies the slot picked in the calendar (input arrives after construction)', async () => {
    const fixture = TestBed.createComponent(BookingForm);
    fixture.componentRef.setInput('prefill', {
      date: '2030-03-14',
      start: '17:30',
      roomId: 'atlas',
    });
    await fixture.whenStable();

    const value = fixture.componentInstance.form.getRawValue();
    expect(value.date).toBe('2030-03-14');
    expect(value.start).toBe('17:30');
    expect(value.end).toBe('18:30');
    expect(value.roomId).toBe('atlas');
  });

  it('never suggests an end time past business hours', async () => {
    const fixture = TestBed.createComponent(BookingForm);
    fixture.componentRef.setInput('prefill', { date: '2030-03-14', start: '18:30' });
    await fixture.whenStable();

    expect(fixture.componentInstance.form.getRawValue().end).toBe('19:00');
  });
});
