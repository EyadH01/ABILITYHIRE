# Inclusive language

Every text in AbilityHire follows this glossary: screens, emails, notifications, help guides, the assistant and the documents. Speak about access and accommodations before you speak about a disability. Show people as job seekers, colleagues and experts. Ask: "does this person need to know about a disability here, or about what makes the place work for them?"

`tests/unit/test_inclusive_language.py` fails when a term from the "avoid" columns appears in a translation, a template, a script or a document.

## Arabic

Write simple Modern Standard Arabic.

| Prefer | Avoid | Why |
|---|---|---|
| ذوو الهمم (nominative), ذوي الهمم (genitive and accusative) | ذوي الإعاقة، المعاقين، المعاقون | Names people by their determination. Use the correct case: "يعمل ذوو الهمم"، "لذوي الهمم" |
| الأشخاص ذوو الإعاقة (ذوو الهمم) | the same term anywhere else | The term in Jordanian law No. 20 of 2017. Only on formal pages (terms, privacy policy, about), once per page |
| الاحتياجات، التسهيلات المطلوبة | نوع الإعاقة، أنواع الإعاقات | What a person needs is useful; a label is not |
| التسهيلات التي يوفرها مكان العمل | الإعاقات التي يستعد لها | The workplace adapts, not the person |
| وثيقة داعمة | وثيقة الإعاقة | Says what the document is for |
| مواقف مخصصة لذوي الهمم | مواقف المعاقين، مواقف لذوي الإعاقة | Names who the space is kept for |
| مكان سهل الوصول، مكان مهيأ لذوي الهمم | مكان مهيأ للمعاقين | Describes the place |
| مستخدم كرسي متحرك | مقعد، حبيس الكرسي | A wheelchair gives freedom |
| شخص كفيف، من ذوي الإعاقة البصرية | أعمى | Person first |
| شخص أصم، يستخدم لغة الإشارة | أصم وأبكم | Deaf people have a language |
| لديه | يعاني من، ضحية | No pity |
| شخص، زميل، باحث عن عمل | حالة خاصة، ذوو الاحتياجات الخاصة، عاجز | People are not cases |

## English

| Prefer | Avoid | Why |
|---|---|---|
| people with disabilities | disabled people, the disabled, handicapped, differently abled | Person first; euphemisms hide real barriers |
| accessibility needs | disability type, type of disability | Asks what helps |
| workplace accommodations, accessibility support | special needs | Needs are not special |
| supporting document | disability document | Says what the document is for |
| accessible parking | disabled parking | The space is accessible |
| wheelchair user | confined to a wheelchair, wheelchair-bound | A wheelchair gives freedom |
| blind or low-vision people | the blind | Person first |
| Deaf or hard-of-hearing people | deaf and dumb | Deaf people have a language |
| has | suffers from, victim of | No pity |
| non-visible or hidden disability | invalid | Accurate |

## What does not change

- Database columns and stored values (`disability_type`, "Visual impairment") keep their names. Every label around them follows the glossary.
- OpenStreetMap tags such as `parking_space=disabled` are part of that data.
- Names of organizations are shown as they are written by them.

## The assistant

The system prompt must include these rules, and the assistant must use the preferred terms even when the question uses another one. It never corrects the person who asks.
