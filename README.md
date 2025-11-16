## JSON CLI Parser Tool

Processes JSON files in a folder, validates the JSON based on the schema defined below, extracts fields and outputs the results to a log file.

The CLI tool will initially scan the `data/` folder for any files existing, parsing them and logging the results.

If any files are added it will parse and log for each subsequent file. At anytime you may stop the CLI tool and it will output the results to the `process.log`  file with the results.

## Usage

```bash
git clone https://github.com/cking94/json-cli-parser

cd json-cli-parser

npm install

npm run start

npm run clean 
```

### Schema

```bash
//Each input JSON file must contain at minimum:

{
  "id": string,
  "timestamp": string (ISO-8601),
  "payload": object
}
```

if the tool does not detect these attributes, the parser will log the file as invalid

if the file does not have proper JSON syntax, the parser will log the file as invalid

if both the JSON syntax is correct and the attributes are present, the file gets processed in the `processed/` folder




