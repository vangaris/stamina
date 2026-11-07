import { describe, expect, it } from 'vitest';
import { INGREDIENTS } from '../data/ingredients.ts';
import { TEMPLATES } from '../data/templates.ts';
import { findNeverAdviseTerm } from './find-never-advise-term.ts';

describe('findNeverAdviseTerm', () => {
  it.each([
    'Add a scoop of protein powder',
    'Blend a Protein Shake',
    'Take creatine after training',
    'Rich in Vitamin C',
    'A probiotic yogurt',
    'Good for diabetes',
    'Helps with high blood pressure',
    'It prevents colds',
    'Heals the gut',
    'A detox bowl',
    'Cleanse your system',
    'Boosts testosterone',
    'Burn fat with this',
    'A miracle breakfast',
    'Superfood salad',
    'Take 500 mg daily',
    '2 capsules with water',
    'For coeliac disease',
    'Fights inflammation',
  ])('flags %s in English', (text) => {
    expect(findNeverAdviseTerm(text)).toBeDefined();
  });

  it.each([
    'Συμπλήρωμα πρωτεΐνης',
    'Σκόνη πρωτεΐνης με γάλα',
    'Πάρε κρεατίνη',
    'Βιταμίνη C',
    'Κατάλληλο για διαβήτη',
    'Θεραπεύει το στομάχι',
    'Προλαμβάνει το κρυολόγημα',
    'Αποτοξίνωση με φρούτα',
    'Αυξάνει την τεστοστερόνη',
    'Καίει λίπος',
    'Σούπερφουντ σαλάτα',
    'Πάρε 500 mg',
    'Μία κάψουλα με νερό',
    'Για κοιλιοκάκη',
    'ΘΕΡΑΠΕΥΕΙ',
  ])('flags %s in Greek', (text) => {
    expect(findNeverAdviseTerm(text)).toBeDefined();
  });

  it.each([
    'Cooked in olive oil',
    'A high-protein breakfast',
    'Grill the chicken and serve it over rice.',
    'Scrambled eggs with 150 g spinach and a slice of toast',
    'Greek yogurt with honey and walnuts',
    'Cured ham with melon',
    'A healthy lunch with 2 capsicums',
    'Stir in 200 g of beans',
    'Ψητό κοτόπουλο με ρύζι και ελαιόλαδο',
    'Αυγά με σπανάκι και ψωμί',
    'Νόστιμη σαλάτα με καβούρι και καρκινοειδή',
    'Γιαούρτι με μέλι και καρύδια 150 g',
  ])('lets %s through', (text) => {
    expect(findNeverAdviseTerm(text)).toBeUndefined();
  });

  it.each([
    'Simmer in 200 ml of water',
    'Add 250 ml of milk and 2 scoops of rice',
    'Stir often to prevent sticking',
    'A treat for dessert',
    'Treats for the weekend',
    'Add a boost of flavour with lemon',
    'Two tablespoons of olive oil and 3 tbsp of tahini',
    'Ψήστε σε 200 ml νερό',
    'Δύο μεζούρες ρύζι και ένα κουτάλι ελαιόλαδο',
    'Ανακατέψτε συχνά για να μην κολλήσει',
  ])('keeps the ordinary phrase %s', (text) => {
    expect(findNeverAdviseTerm(text)).toBeUndefined();
  });

  it.each([
    ['Prevention starts at lunch', 'health-claim'],
    ['It boosted my energy', 'superfood-claim'],
    ['Boosts hormones', 'hormone'],
    ['Take two capsules', 'dose'],
    ['Take 3 pills with water', 'dose'],
    ['One tablet a day', 'dose'],
    ['Πάρε δύο κάψουλες', 'dose'],
    ['3 χάπια την ημέρα', 'dose'],
    ['1 δισκίο το πρωί', 'dose'],
    ['500 µg', 'dose'],
    ['500μg', 'dose'],
    ['0.5 mg', 'dose'],
    ['Οι καρκίνοι του εντέρου', 'condition'],
    ['Για πρόληψη νόσων', 'condition'],
    ['Θεραπεία ασθενειών', 'condition'],
    ['Πρόληψης του διαβήτη', 'condition'],
    ['Προλήψεις', 'health-claim'],
  ])('flags the inflection or unit in %s', (text, id) => {
    expect(findNeverAdviseTerm(text)).toBe(id);
  });

  it.each([
    ['sup\u200Bplement', 'zero-width space inside a word'],
    ['vita\u00ADmin C', 'soft hyphen'],
    ['cre\u2060atine', 'word joiner'],
    ['\uFEFFdetox', 'byte order mark'],
    ['ｓｕｐｐｌｅｍｅｎｔ', 'full-width letters'],
    ['suрplement', 'Cyrillic р'],
    ['vіtamin', 'Cyrillic і'],
    ['сreatine', 'Cyrillic с'],
    ['vιtamin', 'Greek ι in a Latin word'],
    ['ρrotein powder', 'Greek ρ in a Latin word'],
    ['proteın powder', 'dotless i'],
    ['protein\u00A0powder', 'no-break space'],
    ['protein   powder', 'several spaces'],
    ['protein\npowder', 'new line'],
    ['protein/powder', 'slash'],
    ['protein_powder', 'underscore'],
    ['protein.powder', 'dot'],
    ['protein·powder', 'middle dot'],
    ['protein\u2011powder', 'non-breaking hyphen'],
    ['pre/workout', 'slash in a hyphenated term'],
    ['pre_workout', 'underscore in a hyphenated term'],
    ['Take 500\u200B mg', 'zero-width space before a unit'],
    ['Take ５００ mg', 'full-width digits'],
    ['Θερα\u00ADπεύει', 'soft hyphen in Greek'],
    ['θεραπεύει'.replace('ε', 'e'), 'Latin e in a Greek word'],
    ['καρκίnοι', 'Latin n in a Greek word'],
    ['διαβήτης'.replace('α', 'a'), 'Latin a in a Greek word'],
  ])('flags %s (%s)', (text) => {
    expect(findNeverAdviseTerm(text)).toBeDefined();
  });

  it('does not read a Greek or Cyrillic word as a term by folding', () => {
    expect(findNeverAdviseTerm('Ψητό κοτόπουλο με ρύζι')).toBeUndefined();
    expect(findNeverAdviseTerm('Борщ с хлебом')).toBeUndefined();
  });

  it('returns a code, never the matched text', () => {
    expect(findNeverAdviseTerm('Take creatine')).toBe('sports-supplement');
    expect(findNeverAdviseTerm('Take 5 mg')).toBe('dose');
  });

  it('does not flag any ingredient or template name of the catalogue', () => {
    const names = [
      ...INGREDIENTS.flatMap((ingredient) => [ingredient.names.en, ingredient.names.el]),
      ...TEMPLATES.flatMap((template) => [template.names.en, template.names.el]),
    ];
    expect(names.filter((name) => findNeverAdviseTerm(name) !== undefined)).toEqual([]);
  });
});
