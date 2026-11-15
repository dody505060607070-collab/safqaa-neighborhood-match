import { describe, expect, it } from 'vitest';
import { isGoogleMapsUrl, parseMapsLink, placeNameFromLink } from './maps-link';

describe('parseMapsLink', () => {
  it('prefers the exact place pin over the map centre', () => {
    expect(parseMapsLink('https://www.google.com/maps/place/x/@24.70,46.60,15z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d24.7136!4d46.6753')).toEqual({ lat: 24.7136, lng: 46.6753 });
  });
  it('reads the map centre from an @ link', () => {
    expect(parseMapsLink('https://www.google.com/maps/@26.3592,43.9818,14z')).toEqual({ lat: 26.3592, lng: 43.9818 });
  });
  it('reads ?q=lat,lng links', () => {
    expect(parseMapsLink('https://maps.google.com/?q=21.4858,39.1925')).toEqual({ lat: 21.4858, lng: 39.1925 });
  });
  it('reads typed coordinates with an Arabic comma', () => {
    expect(parseMapsLink('24.7136، 46.6753')).toEqual({ lat: 24.7136, lng: 46.6753 });
  });
  it('rejects out-of-range or missing coordinates', () => {
    expect(parseMapsLink('https://maps.app.goo.gl/abc')).toBeNull();
    expect(parseMapsLink('95, 200')).toBeNull();
  });
});

describe('isGoogleMapsUrl', () => {
  it('allows only https Google Maps hosts', () => {
    expect(isGoogleMapsUrl('https://maps.app.goo.gl/abc')).toBe(true);
    expect(isGoogleMapsUrl('https://www.google.com.sa/maps/place/x')).toBe(true);
    expect(isGoogleMapsUrl('https://evil.com/maps')).toBe(false);
    expect(isGoogleMapsUrl('http://maps.app.goo.gl/abc')).toBe(false);
  });
  it('extracts a place name when the link has no coordinates', () => {
    expect(placeNameFromLink('https://www.google.com/maps?q=مكتب+الديار+بريدة')).toBe('مكتب الديار بريدة');
  });
});
