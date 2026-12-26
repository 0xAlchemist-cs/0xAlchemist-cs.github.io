---
title: 'Mini Program API Hunt: From Ciphertext to 40,000 Job Rows'
description: 'The mini program encrypted its requests, yet the backend took plain JSON. A job-fair dataset from first probe to export: capture, replay, ID enumeration, and privacy.'
slug: 'wxapp-api-hunt'
references:
  - title: 'mitmproxy documentation'
    url: 'https://docs.mitmproxy.org/stable/'
  - title: 'WeChat Mini Program developer guide'
    url: 'https://developers.weixin.qq.com/miniprogram/dev/framework/'
  - title: 'Python documentation: http.client'
    url: 'https://docs.python.org/3/library/http.client.html'
  - title: 'openpyxl documentation'
    url: 'https://openpyxl.readthedocs.io/en/stable/'
  - title: 'Personal Information Protection Law of the People’s Republic of China (Cyberspace Administration of China)'
    url: 'https://www.cac.gov.cn/2021-08/20/c_1631050028355286.htm'
---

In November I picked up a small request: turn the job-fair data of a recruitment mini program into spreadsheets, listing which companies attend each fair and which positions they are hiring for. By all accounts this is the easiest kind of job. If the data is on the website, export it and go home. But the website showed no job fairs at all. The data existed only inside the mini program.

The result is 40,269 job rows from 3,183 companies, with one workbook per fair. This post describes the route. It lists no endpoint paths and does not name the site. The method is reusable. Whether another site should be collected from, and how much, is a call you have to make yourself.

<figure style="margin: 1.5rem 0">
  <a href="/images/wxapp-api-hunt/six-steps.png">
    <img src="/images/wxapp-api-hunt/six-steps.png" alt="A six-step route, in Chinese: probe for a shared backend, inspect the local package, capture traffic, break the protocol, collect everything, build the tool. Each arrow carries what one step hands to the next: the backend, domain clues, request samples, a minimal request, the full dataset" width="1600" height="1040" loading="lazy" />
  </a>
  <figcaption>The whole route is six steps. The label on each arrow is what that step hands to the next one.</figcaption>
</figure>

Every step tries the cheap option first and moves to the expensive one only when the cheap one fails.

## Step 1: find out which backend holds the data

"This data exists only in the mini program" is half true most of the time. Mini programs, H5 pages, and websites often call the same backend. The only difference is whether the front end ever exposed an entry point. So the first step is not packet capture. It is a probe for a shared origin: request the website, its mobile subdomain, and any other subdomain with curl, and read the endpoints they call and the scripts inlined in their pages.

Here the probe returned one conclusion. The website's single-page app and the mini program call the same backend, and the website simply does not show job-fair data. The lead for translating the dictionary codes later on also came from the website's front-end scripts.

The value of this step is ruling out the worst case. If the data really lived only in the mini program's local cache, the rest of the route would look completely different.

## Step 2: how far the local package gets you

The desktop client of WeChat stores mini program packages on disk. Packages from the 3.x client carry a fixed file header and can be unpacked, which lets you search them for domains and paths. In the 4.x format the decryption key is not inside the package. I stopped there, because step 3 is more direct.

One thing from this step was worth keeping. The mini program's appid is in the request `Referer`, in the form `https://servicewechat.com/{appid}/{version}/page-frame.html`. The string at the end of a mini program code or a scheme link is not the appid.

## Step 3: capture traffic and save the samples

Capture uses mitmproxy. Install its own root certificate for the current user, point the system proxy at it, then open the mini program in the desktop client and use it as usual. Its traffic now passes through the proxy. When the target process ignores the system proxy, switch to a local mode that covers only that process. That one needs administrator rights.

I also wrote a 148-line addon. It writes each request, response, and WebSocket frame as one line of JSON, appended to a single file. WeChat's own domains and static resources such as images, fonts, and scripts are skipped by default. All later protocol analysis works from this saved sample.

Two details are worth writing down.

The first is the text limit. Encrypted bodies are long. The default of 8,000 characters truncates the sample, and a truncated sample cannot be analyzed, so the limit went up to 500,000.

The second is noise. The Windows network connectivity check and the PC vendor's telemetry send requests on a regular schedule. They have nothing to do with the target. Filter them out.

## Step 4: break the protocol with a plain replay

The captured request bodies carried a custom encrypted prefix. On seeing encryption, the instinct is to hunt for the decryption routine, which usually sits in the mini program's scripts.

I reversed the order. Leave the encryption alone, resend the request as it was, and swap only the body for plain JSON. The backend returned the same data. So "breaking the protocol" turned out to mean "removing the encryption".

One thing held me up for a while: an optional authorization header. When nobody is logged in, the mini program still sends this header, with an empty string as its value. Copy that empty value and the backend answers "login expired", which looks like a login requirement. Removing headers one at a time showed that deleting this header entirely makes the same endpoint, with the same parameters, return the data to a guest.

Two lessons. An encrypted prefix does not mean the payload must be decrypted. An empty authorization header is not the same as no authorization header.

## Step 5: collect everything by auto-increment ID

Job fair IDs are auto-increment integers. It does not matter that the list endpoint cannot be guessed: request the detail endpoint ID by ID, and every fair can be enumerated. Probing upward stops after 40 consecutive missing IDs. Each run then re-checks the most recent 150 IDs, to refresh the records it already has and to pick up fairs that went online later.

Each page returns 100 rows. Enumerated values arrive as codes; education level, for instance, is a number. The translation table comes from a dictionary endpoint, with a built-in table as the fallback. The lead for the dictionary type names was a function in the website's front-end scripts that turns a code into a label.

"Not started yet" cannot be trusted from the status field alone, either. That field contains dirty data, so the real test combines the online status with the start time.

One incremental run, as recorded in `run.log`, went like this: 1,472 fairs known, a highest ID of 1,654, 236 requests, 20 pending fairs all exported, exit code 0.

## Step 6: turn it into a tool that runs again

Between a one-off script and a tool that runs again and again stand these items.

- **Connections.** Each thread keeps one long-lived connection and rebuilds it with a backoff after a drop. Measured against a fresh TCP and TLS handshake per request, this is about 50 times faster.
- **Rate.** Wait 0.15 s before each request, and fetch job details with a concurrency of 3. Do not knock the other side over.
- **Cache.** Results go into sqlite. A cached job detail is valid for 12 hours and kept for at most 30 days. Delete the cache file and the next run rescans everything on its own.
- **Egress.** The host is a constant, and the path must be on an allowlist. The HTTP client does not follow redirects. If the domain resolves to anything but a public address, the connection is refused.
- **Export.** One xlsx per fair with three fixed sheets: job details, participating companies, and fair information. Fair names come off the network, so they are sanitized before they reach a file name. A summary sheet with filters sits on top. A `.bat` file runs on a double-click or from Task Scheduler, and writes its output to a log.

The current size is 447 workbooks: 427 past fairs and 20 that had not started when they were exported. 10 of them contain no jobs. The 437 that do hold 40,269 rows from 3,183 companies.

## Personal information

The API responses include HR mobile numbers and the contact numbers of organizers and schools. How that kind of information is handled is written into the tool, not left to memory:

- Contact fields are neither stored nor exported.
- Mobile numbers that appear in free text are masked, in the form `138****1234`.
- Masking cannot watch the phone field alone, because some HR staff put their number in the name field.

Before writing this post I scanned the summary sheet again. Across 40,269 rows there are 0 unmasked 11-digit mobile numbers, and 455 cells that carry a mask.

The rest is discipline rather than code. Collect only recruitment information that was published publicly, follow the site's terms, keep the request rate low, and use the result for personal research and job hunting only. The repository is private and holds code and documents only. Its `.gitignore` is written as an allowlist, so nothing but scripts and documents can get in.

## Pitfalls

<div style="overflow-x: auto">
  <table style="display: table; width: 100%; min-width: 560px; overflow-wrap: normal">
  <thead>
    <tr>
      <th>Symptom</th>
      <th>Cause</th>
      <th>Fix</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Response samples were incomplete</td>
      <td>Text limit too small, ciphertext truncated</td>
      <td>Raise the limit to 500,000 characters</td>
    </tr>
    <tr>
      <td>Assumed decryption came first</td>
      <td>Request bodies carried an encrypted prefix</td>
      <td>Replay with plain JSON first; the backend accepted it</td>
    </tr>
    <tr>
      <td>Kept getting "login expired"</td>
      <td>An empty authorization header read as a bad credential</td>
      <td>Delete the header entirely</td>
    </tr>
    <tr>
      <td>Fields full of numbers</td>
      <td>Enumerated values were never translated</td>
      <td>Fetch translations from the dictionary endpoint, with a built-in table as fallback</td>
    </tr>
    <tr>
      <td>Throughput would not rise</td>
      <td>A fresh TCP and TLS connection per request</td>
      <td>One long-lived connection per thread</td>
    </tr>
    <tr>
      <td>Playwright could not open the website</td>
      <td>The single-page app timed out on load</td>
      <td>Render it with ego-browser instead</td>
    </tr>
  </tbody>
</table>
</div>

## Closing

The two steps that saved the most time were the first and the fourth: confirm that the job is worth doing, then try the simplest thing. The step that cost the most time was the sixth, and it decides whether this gets done once or can be done every time.

One more thing deserves its own paragraph. Public recruitment information is worth organizing into something more useful. What makes that acceptable is that no phone number belonging to any person ends up in the exported sheets. That rule lives inside the tool and is enforced by code.
