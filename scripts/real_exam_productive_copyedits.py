"""Source-page corrections to writing and speaking. Preserve quoted learner errors."""
import re


# Keys identify the physical PDF leaf (one-based), not a page in a reflowed edition.
# Replace whole phrases when the same word has another, accurate use on the page.
EDITS = {
    ('cam3-a', 163, 'sample'): [('5 millions traveller', '5 milions traveller'),
                                  ('It was almost twice', 'It was alomost twice')],
    ('cam3-a', 164, 'sample'): [('Each division has', 'Each divisions have'),
                                  ('who teaches the player', 'who teachs the player'),
                                  ('they show to the people', 'they shows to the people'),
                                  ('player of Manchester United', 'player of Manchaster United')],
    ('cam4-a', 168, 'sample'): [('doitish', 'doltish')],
    ('cam6-a', 167, 'sample'): [('destrone', 'destronye')],
    ('cam7-a', 169, 'sample'): [('just below consumption of fish also declined, but much less significantly to just below', 'just below')],
    ('cam8-a', 168, 'sample'): [('pacheted chips', 'packeted chips')],
    ('cam9-a', 95, 'prompt'): [('people ina\ncommunity', 'people in a community')],
    ('cam9-a', 156, 'sample'): [('over the last two years the end of the period in question, though the growth slowed over the last two years', 'over the last two years')],
    ('cam9-a', 159, 'sample'): [('not those not universal, and additional facilities might simply attract the already fit, not those', 'not those')],
    ('cam9-a', 160, 'sample'): [('Consumption a gradual increase, with the two fuels equal between 1985 and 1990. Consumption', 'Consumption')],
    ('cam11-a', 135, 'comment'): [('tones/tonnes, decrease', 'tones/tonnes, deacrease')],
    ('cam11-a', 136, 'sample'): [("should't", "shouldn’t"), ('mea nthat', 'mean that')],
    ('cam11-a', 138, 'comment'): [('So the governments put', 'So the goverments put')],
    ('cam11-g', 133, 'comment'): [('negative consequences', 'negative concequences'),
                                   ('meat/meet, consequences', 'meat/meet, concequences')],
    ('cam11-g', 136, 'comment'): [('nowdays, personality)', 'nowdays, personalitys)')],
    ('cam12-a', 126, 'sample'): [('neccessary', 'neccessery')],
    ('cam12-a', 127, 'sample'): [('Istip', 'Islip')],
    ('cam12-g', 136, 'sample'): [('altholic', 'alhcolic')],
    ('cam12-g', 137, 'comment'): [('intelligent | positive | throught/through', 'intellegent | possitive | throght/through')],
    ('cam12-g', 137, 'sample'): [('intelligent', 'intellegent'), ('positive contribution', 'possitive contribution'), ('throught', 'throght')],
    ('cam12-g', 138, 'sample'): [('seisirely', 'sesirelly')],
    ('cam13-a', 135, 'sample'): [('divided the countris', 'divied the countris'), ('the developed countries', 'the develped countries'),
                                  ('thie civilian', 'thie civilan'), ('the captalism is bad', 'the captialism is bad')],
    ('cam13-g', 122, 'sample'): [('arrigh', 'arrgh'), ('BlG', 'BIG')],
    ('cam15-a', 137, 'sample'): [('consultantants', 'concultantants')],
    ('cam16-g', 136, 'sample'): [('uncomfortable', 'unconfortable'), ('Chareng or escape', 'Charenge or escape'),
                                  ('your chareng.', 'your charenge.'), ('choose chareng,', 'choose charenge,')],
    ('cam16-g', 136, 'comment'): [('uncomfortable / uncomfortable', 'unconfortable / uncomfortable')],
    ('cam17-g', 139, 'sample'): [('brought throught your website', 'broght throght your websit')],
    ('cam17-g', 139, 'comment'): [('brought throught your website', 'broght throght your website')],
    ('cam18-g', 134, 'sample'): [('wying for', 'vying for')],
}


def apply_productive(book_id, tests):
    for test in tests:
        for skill, items in [('speaking', 'parts'), ('writing', 'tasks')]:
            paper = test.get(skill, {})
            source = paper.get('sourceBook', book_id)
            for task in paper.get(items, []):
                for field in ('prompt', 'sample', 'comment'):
                    if field not in task:
                        continue
                    text = task[field]
                    for page in task['sourcePages' if field == 'prompt' else 'samplePages']:
                        for before, after in EDITS.get((source, page, field), []):
                            text = text.replace(before, after)
                    if field == 'comment':
                        # In print a thin vertical rule separates successive quotations.
                        text = re.sub(r'\s+\|\s+', ' · ', text)
                    task[field] = text
