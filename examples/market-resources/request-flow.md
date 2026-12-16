<!-- layout: diagram | eyebrow: 系统设计 | cite-label: Mermaid · Flowcharts | cite: https://mermaid.js.org/syntax/flowchart.html -->

# 一次请求，从浏览器到哪里？

命中缓存时在本地读取数据。需要新数据时，请求经过网关，再交给对应的服务。

```mermaid
flowchart LR
    UI[浏览器] --> Cache[本地缓存]
    UI --> API[服务网关]
    API --> Auth[身份服务]
    API --> Orders[订单服务]

%% Mermaid flowchartexample adapted by Aimake Studio. Source and license: https://github.com/mermaid-js/mermaid/blob/develop/LICENSE
%% The MIT License (MIT)
%%
%% Copyright (c) 2014 - 2022 Knut Sveidqvist
%%
%% Permission is hereby granted, free of charge, to any person obtaining a copy
%% of this software and associated documentation files (the "Software"), to deal
%% in the Software without restriction, including without limitation the rights
%% to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
%% copies of the Software, and to permit persons to whom the Software is
%% furnished to do so, subject to the following conditions:
%%
%% The above copyright notice and this permission notice shall be included in all
%% copies or substantial portions of the Software.
%%
%% THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
%% IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
%% FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
%% AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
%% LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
%% OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
%% SOFTWARE.
```
