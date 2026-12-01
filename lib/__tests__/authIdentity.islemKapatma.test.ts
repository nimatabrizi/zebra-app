/**
 * İşlem Kapatma görünürlük — Bektaş Önal / Çiğdem Yurtman isim eşleşmesi.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { canSeeIslemKapatma } from '../authIdentity';

describe('canSeeIslemKapatma', () => {
  it('matches Bektaş Önal variants including middle name and reverse order', () => {
    const positives = [
      'Bektaş Önal',
      'BEKTAŞ ÖNAL',
      'Bektas Onal',
      'Bektaş  Önal',
      ' Bektaş Önal',
      'Bektaş Önal Batı',
      'Bektaş Ali Önal',
      'Önal Bektaş',
      'Bektaş-Önal',
      'Bektaş\u00A0Önal',
    ];
    for (const name of positives) {
      assert.equal(canSeeIslemKapatma(name), true, name);
    }
  });

  it('matches Çiğdem Yurtman variants', () => {
    assert.equal(canSeeIslemKapatma('Çiğdem Yurtman'), true);
    assert.equal(canSeeIslemKapatma('Cigdem Yurtman'), true);
    assert.equal(canSeeIslemKapatma('Çiğdem A. Yurtman'), true);
  });

  it('rejects unrelated names', () => {
    assert.equal(canSeeIslemKapatma('Gürbüz Bektaş'), false);
    assert.equal(canSeeIslemKapatma('Ahmet Önal'), false);
    assert.equal(canSeeIslemKapatma('Nima Tabrizi'), false);
    assert.equal(canSeeIslemKapatma(''), false);
    assert.equal(canSeeIslemKapatma(null), false);
  });
});
