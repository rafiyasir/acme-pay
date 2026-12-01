import type { Country } from '../../domain/countries.js';
import type { EmploymentType, JobTitle } from '../../domain/job-titles.js';

export const EMPLOYEE_COUNT = 10_000;
export const RANDOM_SEED = 20261130;
export const FIRST_HIRE_DATE = '2015-01-01';
// A fixed "today", so the same hire dates are generated and valid on every run.
export const REFERENCE_DATE = '2026-11-30';

// Percent of all employees in each country.
export const COUNTRY_SHARES: Record<Country, number> = {
  IN: 40,
  US: 25,
  GB: 12,
  DE: 10,
  CA: 7,
  SG: 6,
};

// The same in every country.
export const JOB_TITLE_SHARES: Record<JobTitle, number> = {
  'Software Engineer': 30,
  'Senior Software Engineer': 20,
  'Sales Executive': 14,
  'QA Engineer': 12,
  'Data Analyst': 10,
  'Product Manager': 6,
  'Engineering Manager': 4,
  'HR Business Partner': 4,
};

export const EMPLOYMENT_TYPE_SHARES: Record<EmploymentType, number> = {
  'full-time': 85,
  'part-time': 7,
  contractor: 8,
};

// Illustrative gross annual salaries in the local currency (S1, S2, SD2).
export const BASE_SALARY: Record<Country, Record<JobTitle, number>> = {
  IN: {
    'Engineering Manager': 4_500_000,
    'Senior Software Engineer': 3_200_000,
    'Software Engineer': 1_800_000,
    'QA Engineer': 1_200_000,
    'Product Manager': 3_000_000,
    'Data Analyst': 1_300_000,
    'Sales Executive': 1_000_000,
    'HR Business Partner': 1_600_000,
  },
  US: {
    'Engineering Manager': 190_000,
    'Senior Software Engineer': 160_000,
    'Software Engineer': 120_000,
    'QA Engineer': 95_000,
    'Product Manager': 150_000,
    'Data Analyst': 90_000,
    'Sales Executive': 80_000,
    'HR Business Partner': 100_000,
  },
  GB: {
    'Engineering Manager': 105_000,
    'Senior Software Engineer': 85_000,
    'Software Engineer': 60_000,
    'QA Engineer': 45_000,
    'Product Manager': 78_000,
    'Data Analyst': 45_000,
    'Sales Executive': 42_000,
    'HR Business Partner': 55_000,
  },
  DE: {
    'Engineering Manager': 110_000,
    'Senior Software Engineer': 90_000,
    'Software Engineer': 65_000,
    'QA Engineer': 55_000,
    'Product Manager': 85_000,
    'Data Analyst': 55_000,
    'Sales Executive': 52_000,
    'HR Business Partner': 65_000,
  },
  CA: {
    'Engineering Manager': 165_000,
    'Senior Software Engineer': 135_000,
    'Software Engineer': 100_000,
    'QA Engineer': 80_000,
    'Product Manager': 125_000,
    'Data Analyst': 78_000,
    'Sales Executive': 70_000,
    'HR Business Partner': 85_000,
  },
  SG: {
    'Engineering Manager': 180_000,
    'Senior Software Engineer': 140_000,
    'Software Engineer': 95_000,
    'QA Engineer': 72_000,
    'Product Manager': 130_000,
    'Data Analyst': 75_000,
    'Sales Executive': 68_000,
    'HR Business Partner': 90_000,
  },
};

function words(text: string) {
  return text.split(' ');
}

// Plain ASCII and one word each, so an email can be built from any name (SD3).
export const NAMES: Record<Country, { first: string[]; last: string[] }> = {
  IN: {
    first: words(
      'Aarav Aditi Amit Ananya Anil Anjali Arjun Asha Deepak Divya Farhan Gaurav Isha Kavya Kiran Lakshmi Manish Meera Mohit Neha Nikhil Pooja Priya Rahul Rajesh Ravi Rohan Sandeep Sanjay Shreya Sneha Sunil Suresh Swati Tanvi Varun Vikram Vivek Yash Zoya',
    ),
    last: words(
      'Agarwal Ahmed Banerjee Bhat Bose Chatterjee Chopra Das Desai Dutta Ghosh Gupta Iyer Jain Joshi Kapoor Khan Kulkarni Kumar Malhotra Mehta Menon Mishra Mukherjee Nair Pandey Patel Pillai Rao Reddy Roy Saxena Shah Sharma Shetty Singh Sinha Srinivasan Verma Yadav',
    ),
  },
  US: {
    first: words(
      'Aaliyah Aiden Alex Amanda Andrew Ashley Benjamin Brandon Brianna Carlos Chloe Christopher Daniel Destiny Dylan Elijah Emily Ethan Grace Hannah Isabella Jacob Jasmine Jordan Joshua Julia Kayla Kevin Lauren Logan Madison Marcus Megan Michael Nathan Olivia Rachel Samantha Tyler Zachary',
    ),
    last: words(
      'Adams Allen Anderson Bailey Baker Brooks Brown Campbell Carter Clark Collins Cooper Davis Diaz Evans Flores Garcia Gonzalez Green Hall Harris Hernandez Jackson Johnson Jones Lee Lewis Lopez Martinez Miller Mitchell Moore Nelson Parker Perez Ramirez Rivera Robinson Walker Williams',
    ),
  },
  GB: {
    first: words(
      'Abigail Adam Alfie Alice Amelia Archie Arthur Bethany Callum Charlie Charlotte Connor Daisy Eleanor Elliot Ellie Finley Freddie Freya George Harriet Harry Holly Imogen Isla Jack James Jessica Lewis Lily Louis Lucy Matilda Millie Oliver Oscar Phoebe Poppy Rosie Thomas',
    ),
    last: words(
      'Ashworth Barker Bennett Booth Bradshaw Carr Chapman Clarke Cole Dawson Dixon Ellis Fletcher Foster Fraser Gibson Graham Harrison Holmes Hughes Hunt Jenkins Kaur Lloyd Marsh Mason Matthews Murray Palmer Pearson Poole Reid Shaw Simpson Stevens Sutton Turner Walsh Watts Whitehead',
    ),
  },
  DE: {
    first: words(
      'Alexander Andreas Anja Anna Benjamin Birgit Christian Clara Daniel David Elena Elias Emma Felix Finn Florian Hanna Jan Jana Johanna Jonas Julia Katharina Lara Lea Lena Leon Lukas Marie Markus Martin Maximilian Mia Moritz Niklas Paul Sabine Sofia Stefan Tobias',
    ),
    last: words(
      'Albrecht Arnold Bauer Beck Becker Berger Braun Brandt Busch Dietrich Engel Fischer Frank Franke Friedrich Graf Hartmann Haas Hoffmann Horn Huber Keller Klein Koch Kraus Kuhn Lang Lehmann Meyer Neumann Peters Pohl Richter Roth Schmidt Schneider Schulz Vogel Wagner Weber',
    ),
  },
  CA: {
    first: words(
      'Abby Adrien Alexis Amelie Antoine Ava Brayden Brooke Caleb Camille Carter Chantal Cole Danielle Elise Emile Evelyn Gabriel Gavin Hailey Hunter Jade Jerome Julien Keira Liam Luc Mackenzie Maelle Mathieu Maya Nadia Noah Owen Paige Sebastien Simone Tristan Vanessa Xavier',
    ),
    last: words(
      'Beaulieu Bergeron Bouchard Boucher Boyd Campbell Chan Cloutier Cote Desjardins Dube Fontaine Fortin Gagnon Gauthier Girard Grant Hamilton Lapointe Lavoie Leblanc Leclerc MacDonald Martel McKay Morin Nadeau Nguyen Ouellet Pelletier Poirier Roy Sandhu Savard Sinclair Stewart Thibault Tremblay Wong Young',
    ),
  },
  SG: {
    first: words(
      'Adeline Aisha Alvin Amirah Benjamin Bryan Charmaine Cheryl Daniel Darren Desmond Divya Eileen Farah Faizal Gerald Hafiz Hui Irfan Ivan Jasmine Jia Joel Karthik Kelvin Li Mei Marcus Nadiah Nicholas Priya Rachel Ravi Serene Shanti Siti Terence Vanessa Wei Xin',
    ),
    last: words(
      'Abdullah Ang Aziz Chan Chen Cheong Chew Chia Chong Chua Goh Hamid Heng Ho Ibrahim Ismail Koh Krishnan Kwek Lau Lee Leong Lim Loh Low Menon Nair Ng Ong Pillai Quek Rahman Seah Sim Tan Tay Teo Toh Wong Yeo',
    ),
  },
};
