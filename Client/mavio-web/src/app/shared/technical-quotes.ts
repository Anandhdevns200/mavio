export type QuoteModule = 'home' | 'about' | 'services' | 'technology' | 'products';

export interface TechnicalQuote {
  id: string;
  authorName: string;
  penName?: string;
  profession: string;
  famousBook: string;
  quote: string;
  category: string;
  highlightedWords: string;
  imagePath?: string;
  imageSource?: string;
  imageLicence?: string;
  imageAttribution?: string;
  quoteSource: string;
  applicableModules: readonly QuoteModule[];
  displayOrder: number;
}

export const technicalQuotes: readonly TechnicalQuote[] = [
  {
    id: 'kay', authorName: 'Alan Kay',
    profession: 'Computer scientist and object-oriented programming pioneer',
    famousBook: 'The Dynabook concept',
    quote: 'The best way to predict the future is to invent it.',
    category: 'Innovation', highlightedWords: 'invent it',
    imagePath: '/media/quotes/kay.webp',
    imageSource: 'https://commons.wikimedia.org/wiki/File:Computer_scientist_Alan_Kay.jpg',
    imageLicence: 'by-sa/4.0', imageAttribution: 'Ryan Johnson',
    quoteSource: 'https://e1-cause.science.psu.edu/cause/resources/library/r1938',
    applicableModules: ['home', 'about'], displayOrder: 1
  },
  {
    id: 'martin', authorName: 'Robert C. Martin', penName: 'Uncle Bob',
    profession: 'Software engineer and author', famousBook: 'Clean Architecture',
    quote: 'The only way to go fast, is to go well.',
    category: 'Software craftsmanship', highlightedWords: 'go well',
    imagePath: '/media/quotes/martin.webp',
    imageSource: 'https://commons.wikimedia.org/wiki/File:Robert_C._Martin_surrounded_by_computers_(cropped).jpg',
    imageLicence: 'by-sa/4.0', imageAttribution: 'Angelacleancoder',
    quoteSource: 'https://www.papiro-bookstore.com/wp-content/uploads/2021/12/Clean-Architecture.pdf#page=16',
    applicableModules: ['home', 'services'], displayOrder: 2
  },
  {
    id: 'fowler', authorName: 'Martin Fowler',
    profession: 'Software architect and author', famousBook: 'Refactoring',
    quote: 'Any fool can write code that a computer can understand. Good programmers write code that humans can understand.',
    category: 'Maintainability', highlightedWords: 'humans can understand',
    imagePath: '/media/quotes/fowler.webp',
    imageSource: 'https://commons.wikimedia.org/wiki/File:Martin_Fowler_(2008).jpg',
    imageLicence: 'by/2.0', imageAttribution: 'Ade Oshineye',
    quoteSource: 'https://www.thoughtworks.com/en-us/insights/books/refactoring2',
    applicableModules: ['home', 'services'], displayOrder: 3
  },
  {
    id: 'dijkstra', authorName: 'Edsger W. Dijkstra',
    profession: 'Computer scientist', famousBook: 'Structured programming',
    quote: 'Simplicity is prerequisite for reliability.',
    category: 'Reliable architecture', highlightedWords: 'reliability',
    imagePath: '/media/quotes/dijkstra.webp',
    imageSource: 'https://commons.wikimedia.org/wiki/File:Edsger_Wybe_Dijkstra.jpg',
    imageLicence: 'by-sa/3.0', imageAttribution: 'Hamilton Richards',
    quoteSource: 'https://www.cs.virginia.edu/~evans/cs655/readings/ewd498.html',
    applicableModules: ['home', 'technology'], displayOrder: 4
  },
  {
    id: 'knuth', authorName: 'Donald Knuth',
    profession: 'Computer scientist and author', famousBook: 'The Art of Computer Programming',
    quote: 'Premature optimization is the root of all evil.',
    category: 'Engineering discipline', highlightedWords: 'Premature optimization',
    imagePath: '/media/quotes/knuth.webp',
    imageSource: 'https://commons.wikimedia.org/wiki/File:2012-06-16_Don_Knuth_on_An_Algorithmic_View_of_the_Universe.jpg',
    imageLicence: 'by/2.0', imageAttribution: 'Dennis Hamilton (orcmid)',
    quoteSource: 'https://www.cs.sjsu.edu/~mak/archive/CS185C/KnuthStructuredProgrammingGoTo.pdf#page=8',
    applicableModules: ['home', 'technology'], displayOrder: 5
  },
  {
    id: 'norman', authorName: 'Don Norman',
    profession: 'Cognitive scientist and design researcher', famousBook: 'The Design of Everyday Things',
    quote: 'Two of the most important characteristics of good design are discoverability and understanding.',
    category: 'Human-centred design', highlightedWords: 'discoverability and understanding',
    imagePath: '/media/quotes/norman.webp',
    imageSource: 'https://commons.wikimedia.org/wiki/File:Donald_Norman_at_AWF05.jpg',
    imageLicence: 'by/2.0', imageAttribution: 'Jordan Fischer',
    quoteSource: 'https://openlab.citytech.cuny.edu/aujimtec2210sp2024/files/2019/01/Chapter1_TheDesignofEverydayThings.pdf#page=4',
    applicableModules: ['home', 'products'], displayOrder: 6
  }
];
