# CONTRACTS — the published artifact contracts (generated; do not edit)

Derived from the Zod schemas in `packages/contracts/src/index.ts` — one definition per
artifact shape (I4). Regenerate with `bun run contracts`. Parsing an artifact against its
schema is the fail-closed step: drift between bytes and contract dies at parse, never
renders (I6). Prose floors and hedge rules are gate logic (pipeline/test and the P0b
gates), intentionally not part of the structural schema.

Families (I4, five ever): release · tiles · entities · place briefing · year dossier.
`LensMapSnapshot` is a surface extension of the year-dossier family (owner decision at
P0a ⑤), not a sixth family.

## ReleaseManifest

The release family (release manifest, builds/<id>/release.json): every published object pinned by sha256, the source revisions it derives from (I6), and the scoreboard (§8) — prose words shipped, fusion rate of shipped model prose (null when none shipped). Written atomically: artifacts first, latest.json pointer last.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "buildId": {
      "type": "string",
      "pattern": "^b-\\d{8}T\\d{6}Z-[a-f0-9]{8}$"
    },
    "createdAt": {
      "type": "string",
      "minLength": 1
    },
    "artifacts": {
      "minItems": 1,
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "key": {
            "type": "string",
            "pattern": "^[a-z0-9][a-z0-9/-]*(\\/[a-z0-9][a-z0-9.-]*)*\\.json$"
          },
          "kind": {
            "type": "string",
            "enum": [
              "year-dossier",
              "entity-record",
              "search-index",
              "place-briefing",
              "point-layers",
              "walk-index",
              "ground-index"
            ]
          },
          "sha256": {
            "type": "string",
            "pattern": "^[a-f0-9]{64}$"
          },
          "bytes": {
            "type": "integer",
            "exclusiveMinimum": 0,
            "maximum": 9007199254740991
          }
        },
        "required": [
          "key",
          "kind",
          "sha256",
          "bytes"
        ]
      }
    },
    "sourceRevisions": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "sourceId": {
            "type": "string",
            "minLength": 1
          },
          "recordId": {
            "type": "string",
            "minLength": 1
          },
          "title": {
            "type": "string",
            "minLength": 1
          },
          "url": {
            "type": "string",
            "minLength": 1
          },
          "version": {
            "type": "string",
            "minLength": 1
          },
          "checksumSha256": {
            "type": "string",
            "pattern": "^[a-f0-9]{64}$"
          }
        },
        "required": [
          "sourceId",
          "recordId",
          "title",
          "url",
          "version",
          "checksumSha256"
        ]
      }
    },
    "scoreboard": {
      "type": "object",
      "properties": {
        "yearPages": {
          "type": "integer",
          "minimum": 0,
          "maximum": 9007199254740991
        },
        "proseWords": {
          "type": "integer",
          "minimum": 0,
          "maximum": 9007199254740991
        },
        "fusionRatePer100": {
          "type": [
            "number",
            "null"
          ]
        }
      },
      "required": [
        "yearPages",
        "proseWords",
        "fusionRatePer100"
      ]
    }
  },
  "required": [
    "buildId",
    "createdAt",
    "artifacts",
    "sourceRevisions",
    "scoreboard"
  ]
}
```

## ReleasePointer

The release family's atomic pointer (latest.json): names the current build and carries the release manifest's checksum, so readers verify the manifest before trusting it. Served with no-cache; everything under builds/<id>/ is immutable.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "buildId": {
      "type": "string",
      "pattern": "^b-\\d{8}T\\d{6}Z-[a-f0-9]{8}$"
    },
    "releaseSha256": {
      "type": "string",
      "pattern": "^[a-f0-9]{64}$"
    }
  },
  "required": [
    "buildId",
    "releaseSha256"
  ]
}
```

## YearDossier

The /year/<year> page (year-dossier family). Type-driven layout: lede, 2–4 throughlines, state of the world, register grouped by lens, threads out. Renderer rule: a ruler realm is suppressed when the title already contains it. Prose floors and the 'never assembles N records' rule are gate logic, not schema.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "year": {
      "type": "integer",
      "minimum": -9007199254740991,
      "maximum": 9007199254740991
    },
    "lede": {
      "type": "object",
      "properties": {
        "text": {
          "type": "string",
          "minLength": 1
        },
        "subjects": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "name": {
                "type": "string",
                "minLength": 1
              },
              "door": {
                "type": "string",
                "pattern": "^[a-z0-9-]+$"
              }
            },
            "required": [
              "name",
              "door"
            ]
          }
        },
        "revision": {
          "type": "string",
          "minLength": 1
        },
        "evidenceChecksum": {
          "type": "string",
          "minLength": 64,
          "maxLength": 64
        }
      },
      "required": [
        "text",
        "subjects"
      ]
    },
    "throughlines": {
      "minItems": 2,
      "maxItems": 4,
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "minLength": 1
          },
          "lens": {
            "type": "string",
            "enum": [
              "power-conflict",
              "belief-meaning",
              "knowledge-ideas",
              "society-culture",
              "exchange-movement",
              "crisis-catastrophe"
            ]
          },
          "title": {
            "type": "string",
            "minLength": 1
          },
          "text": {
            "type": "string",
            "minLength": 1
          },
          "cites": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "name": {
                  "type": "string",
                  "minLength": 1
                },
                "door": {
                  "type": "string",
                  "pattern": "^[a-z0-9-]+$"
                }
              },
              "required": [
                "name",
                "door"
              ]
            }
          }
        },
        "required": [
          "id",
          "lens",
          "title",
          "text",
          "cites"
        ]
      }
    },
    "state": {
      "type": "object",
      "properties": {
        "rulers": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "name": {
                "type": "string",
                "minLength": 1
              },
              "title": {
                "type": "string",
                "minLength": 1
              },
              "realm": {
                "type": "string",
                "minLength": 1
              },
              "reign": {
                "type": "array",
                "prefixItems": [
                  {
                    "type": "integer",
                    "minimum": -9007199254740991,
                    "maximum": 9007199254740991
                  },
                  {
                    "type": "integer",
                    "minimum": -9007199254740991,
                    "maximum": 9007199254740991
                  }
                ],
                "items": false,
                "minItems": 2,
                "maxItems": 2
              },
              "door": {
                "type": "string",
                "pattern": "^[a-z0-9-]+$"
              }
            },
            "required": [
              "name",
              "title",
              "realm",
              "reign",
              "door"
            ]
          }
        },
        "wars": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "name": {
                "type": "string",
                "minLength": 1
              },
              "parties": {
                "type": "string",
                "minLength": 1
              },
              "status": {
                "type": "string",
                "minLength": 1
              },
              "door": {
                "type": "string",
                "pattern": "^[a-z0-9-]+$"
              }
            },
            "required": [
              "name",
              "parties",
              "status",
              "door"
            ]
          }
        },
        "plagues": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "name": {
                "type": "string",
                "minLength": 1
              },
              "note": {
                "type": "string",
                "minLength": 1
              },
              "door": {
                "type": "string",
                "pattern": "^[a-z0-9-]+$"
              }
            },
            "required": [
              "name",
              "note",
              "door"
            ]
          }
        }
      },
      "required": [
        "rulers",
        "wars"
      ]
    },
    "register": {
      "minItems": 1,
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "minLength": 1
          },
          "title": {
            "type": "string",
            "minLength": 1
          },
          "lens": {
            "type": "string",
            "enum": [
              "power-conflict",
              "belief-meaning",
              "knowledge-ideas",
              "society-culture",
              "exchange-movement",
              "crisis-catastrophe"
            ]
          },
          "text": {
            "type": "string",
            "minLength": 1
          },
          "whyHere": {
            "type": "string",
            "minLength": 1
          },
          "where": {
            "type": "string"
          },
          "starred": {
            "type": "boolean"
          },
          "door": {
            "type": "string",
            "pattern": "^[a-z0-9-]+$"
          }
        },
        "required": [
          "id",
          "title",
          "lens",
          "text",
          "whyHere",
          "door"
        ]
      }
    },
    "threads": {
      "type": "object",
      "properties": {
        "born": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "name": {
                "type": "string",
                "minLength": 1
              },
              "door": {
                "type": "string",
                "pattern": "^[a-z0-9-]+$"
              },
              "when": {
                "type": "string"
              },
              "where": {
                "type": "string"
              },
              "note": {
                "type": "string"
              }
            },
            "required": [
              "name",
              "door"
            ]
          }
        },
        "died": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "name": {
                "type": "string",
                "minLength": 1
              },
              "door": {
                "type": "string",
                "pattern": "^[a-z0-9-]+$"
              },
              "when": {
                "type": "string"
              },
              "where": {
                "type": "string"
              },
              "note": {
                "type": "string"
              }
            },
            "required": [
              "name",
              "door"
            ]
          }
        },
        "places": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "name": {
                "type": "string",
                "minLength": 1
              },
              "door": {
                "type": "string",
                "pattern": "^[a-z0-9-]+$"
              },
              "when": {
                "type": "string"
              },
              "where": {
                "type": "string"
              },
              "note": {
                "type": "string"
              }
            },
            "required": [
              "name",
              "door"
            ]
          }
        }
      },
      "required": [
        "places"
      ]
    }
  },
  "required": [
    "year",
    "lede",
    "throughlines",
    "state",
    "register",
    "threads"
  ]
}
```

## PlaceMomentSidebar

The place-briefing family's §5.1 sidebar surface: lede, polity arcs + reign bars, wars in progress, delta strip, presence-based people constellation, plus the §5.4 cross-place sections (P4 ㉖): other seats' dated evidence nearby in time and space, and elsewhere (far away) at this moment — pure assembly from the committed briefing joins. The optional dossier (SP4) carries the place's narrative chapters: model-written cells adopted only from an audit-passing run, each prose field's internal doors attached at verified character offsets (I7) — the depth behind the sidebar.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "place": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string",
          "minLength": 1
        },
        "door": {
          "type": "string",
          "pattern": "^[a-z0-9-]+$"
        }
      },
      "required": [
        "name",
        "door"
      ]
    },
    "moment": {
      "type": "object",
      "properties": {
        "year": {
          "type": "integer",
          "minimum": -9007199254740991,
          "maximum": 9007199254740991
        },
        "label": {
          "type": "string",
          "minLength": 1
        }
      },
      "required": [
        "year",
        "label"
      ]
    },
    "lede": {
      "type": "object",
      "properties": {
        "text": {
          "type": "string",
          "minLength": 1
        },
        "subjects": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "name": {
                "type": "string",
                "minLength": 1
              },
              "door": {
                "type": "string",
                "pattern": "^[a-z0-9-]+$"
              }
            },
            "required": [
              "name",
              "door"
            ]
          }
        },
        "revision": {
          "type": "string",
          "minLength": 1
        },
        "evidenceChecksum": {
          "type": "string",
          "minLength": 64,
          "maxLength": 64
        }
      },
      "required": [
        "text",
        "subjects"
      ]
    },
    "polityArc": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1
          },
          "door": {
            "type": "string",
            "pattern": "^[a-z0-9-]+$"
          },
          "span": {
            "type": "array",
            "prefixItems": [
              {
                "type": "integer",
                "minimum": -9007199254740991,
                "maximum": 9007199254740991
              },
              {
                "anyOf": [
                  {
                    "type": "integer",
                    "minimum": -9007199254740991,
                    "maximum": 9007199254740991
                  },
                  {
                    "type": "null"
                  }
                ]
              }
            ],
            "items": false,
            "minItems": 2,
            "maxItems": 2
          },
          "note": {
            "type": "string",
            "minLength": 1
          }
        },
        "required": [
          "name",
          "door",
          "span",
          "note"
        ]
      }
    },
    "rulers": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1
          },
          "title": {
            "type": "string",
            "minLength": 1
          },
          "realm": {
            "type": "string",
            "minLength": 1
          },
          "reign": {
            "type": "array",
            "prefixItems": [
              {
                "type": "integer",
                "minimum": -9007199254740991,
                "maximum": 9007199254740991
              },
              {
                "type": "integer",
                "minimum": -9007199254740991,
                "maximum": 9007199254740991
              }
            ],
            "items": false,
            "minItems": 2,
            "maxItems": 2
          },
          "door": {
            "type": "string",
            "pattern": "^[a-z0-9-]+$"
          },
          "note": {
            "type": "string",
            "minLength": 1
          }
        },
        "required": [
          "name",
          "title",
          "realm",
          "reign",
          "door",
          "note"
        ]
      }
    },
    "wars": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1
          },
          "parties": {
            "type": "string",
            "minLength": 1
          },
          "status": {
            "type": "string",
            "minLength": 1
          },
          "begun": {
            "type": "integer",
            "minimum": -9007199254740991,
            "maximum": 9007199254740991
          },
          "door": {
            "type": "string",
            "pattern": "^[a-z0-9-]+$"
          }
        },
        "required": [
          "name",
          "parties",
          "status",
          "begun",
          "door"
        ]
      }
    },
    "delta": {
      "type": "object",
      "properties": {
        "since": {
          "type": "integer",
          "minimum": -9007199254740991,
          "maximum": 9007199254740991
        },
        "note": {
          "type": "string",
          "minLength": 1
        },
        "entries": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "year": {
                "type": "integer",
                "minimum": -9007199254740991,
                "maximum": 9007199254740991
              },
              "kind": {
                "type": "string",
                "enum": [
                  "polity-risen",
                  "polity-fallen",
                  "war-begun",
                  "war-ended",
                  "succession",
                  "work-completed",
                  "disaster"
                ]
              },
              "text": {
                "type": "string",
                "minLength": 1
              },
              "door": {
                "type": "string",
                "pattern": "^[a-z0-9-]+$"
              }
            },
            "required": [
              "year",
              "kind",
              "text"
            ]
          }
        }
      },
      "required": [
        "since",
        "note",
        "entries"
      ]
    },
    "constellation": {
      "type": "object",
      "properties": {
        "domains": {
          "type": "array",
          "items": {
            "type": "string",
            "minLength": 1
          }
        },
        "people": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "name": {
                "type": "string",
                "minLength": 1
              },
              "door": {
                "type": "string",
                "pattern": "^[a-z0-9-]+$"
              },
              "domain": {
                "type": "string",
                "minLength": 1
              },
              "presence": {
                "minItems": 1,
                "type": "array",
                "items": {
                  "type": "string",
                  "enum": [
                    "born",
                    "died",
                    "lived",
                    "worked",
                    "fought",
                    "ruled"
                  ]
                }
              },
              "blurb": {
                "type": "string",
                "minLength": 1
              },
              "initials": {
                "type": "string",
                "minLength": 1,
                "maxLength": 4
              }
            },
            "required": [
              "name",
              "door",
              "domain",
              "presence",
              "blurb",
              "initials"
            ]
          }
        },
        "links": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "between": {
                "type": "array",
                "prefixItems": [
                  {
                    "type": "string",
                    "pattern": "^[a-z0-9-]+$"
                  },
                  {
                    "type": "string",
                    "pattern": "^[a-z0-9-]+$"
                  }
                ],
                "items": false,
                "minItems": 2,
                "maxItems": 2
              },
              "note": {
                "type": "string",
                "minLength": 1
              }
            },
            "required": [
              "between",
              "note"
            ]
          }
        }
      },
      "required": [
        "domains",
        "people",
        "links"
      ]
    },
    "nearby": {
      "type": "object",
      "properties": {
        "note": {
          "type": "string",
          "minLength": 1
        },
        "items": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "place": {
                "type": "object",
                "properties": {
                  "name": {
                    "type": "string",
                    "minLength": 1
                  },
                  "door": {
                    "type": "string",
                    "pattern": "^[a-z0-9-]+$"
                  }
                },
                "required": [
                  "name"
                ]
              },
              "km": {
                "type": "integer",
                "minimum": 0,
                "maximum": 9007199254740991
              },
              "year": {
                "type": "integer",
                "minimum": -9007199254740991,
                "maximum": 9007199254740991
              },
              "end": {
                "type": "integer",
                "minimum": -9007199254740991,
                "maximum": 9007199254740991
              },
              "text": {
                "type": "string",
                "minLength": 1
              },
              "door": {
                "type": "string",
                "pattern": "^[a-z0-9-]+$"
              }
            },
            "required": [
              "place",
              "km",
              "year",
              "text"
            ]
          }
        }
      },
      "required": [
        "note",
        "items"
      ]
    },
    "elsewhere": {
      "type": "object",
      "properties": {
        "note": {
          "type": "string",
          "minLength": 1
        },
        "items": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "place": {
                "type": "object",
                "properties": {
                  "name": {
                    "type": "string",
                    "minLength": 1
                  },
                  "door": {
                    "type": "string",
                    "pattern": "^[a-z0-9-]+$"
                  }
                },
                "required": [
                  "name"
                ]
              },
              "km": {
                "type": "integer",
                "minimum": 0,
                "maximum": 9007199254740991
              },
              "year": {
                "type": "integer",
                "minimum": -9007199254740991,
                "maximum": 9007199254740991
              },
              "end": {
                "type": "integer",
                "minimum": -9007199254740991,
                "maximum": 9007199254740991
              },
              "text": {
                "type": "string",
                "minLength": 1
              },
              "door": {
                "type": "string",
                "pattern": "^[a-z0-9-]+$"
              }
            },
            "required": [
              "place",
              "km",
              "year",
              "text"
            ]
          }
        }
      },
      "required": [
        "note",
        "items"
      ]
    },
    "dossier": {
      "type": "object",
      "properties": {
        "generatedAt": {
          "type": "string",
          "minLength": 1
        },
        "promptVersion": {
          "type": "string",
          "minLength": 1
        },
        "model": {
          "type": "string",
          "minLength": 1
        },
        "fusedPer100": {
          "type": "number",
          "minimum": 0
        },
        "chapters": {
          "minItems": 1,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string",
                "enum": [
                  "people",
                  "power-conflict",
                  "belief",
                  "knowledge",
                  "exchange",
                  "society",
                  "crisis"
                ]
              },
              "revision": {
                "type": "string",
                "minLength": 1
              },
              "evidenceChecksum": {
                "type": "string",
                "minLength": 64,
                "maxLength": 64
              },
              "cell": {
                "type": "object",
                "properties": {
                  "overview": {
                    "type": "object",
                    "properties": {
                      "text": {
                        "type": "string",
                        "minLength": 1
                      },
                      "links": {
                        "type": "array",
                        "items": {
                          "type": "object",
                          "properties": {
                            "text": {
                              "type": "string",
                              "minLength": 2
                            },
                            "offset": {
                              "type": "integer",
                              "minimum": 0,
                              "maximum": 9007199254740991
                            },
                            "door": {
                              "type": "string",
                              "pattern": "^[a-z0-9-]+$"
                            }
                          },
                          "required": [
                            "text",
                            "offset",
                            "door"
                          ]
                        }
                      }
                    },
                    "required": [
                      "text",
                      "links"
                    ]
                  },
                  "shortAnswer": {
                    "type": "object",
                    "properties": {
                      "text": {
                        "type": "string",
                        "minLength": 1
                      },
                      "links": {
                        "type": "array",
                        "items": {
                          "type": "object",
                          "properties": {
                            "text": {
                              "type": "string",
                              "minLength": 2
                            },
                            "offset": {
                              "type": "integer",
                              "minimum": 0,
                              "maximum": 9007199254740991
                            },
                            "door": {
                              "type": "string",
                              "pattern": "^[a-z0-9-]+$"
                            }
                          },
                          "required": [
                            "text",
                            "offset",
                            "door"
                          ]
                        }
                      }
                    },
                    "required": [
                      "text",
                      "links"
                    ]
                  },
                  "paragraphs": {
                    "minItems": 2,
                    "maxItems": 3,
                    "type": "array",
                    "items": {
                      "type": "object",
                      "properties": {
                        "text": {
                          "type": "string",
                          "minLength": 1
                        },
                        "links": {
                          "type": "array",
                          "items": {
                            "type": "object",
                            "properties": {
                              "text": {
                                "type": "string",
                                "minLength": 2
                              },
                              "offset": {
                                "type": "integer",
                                "minimum": 0,
                                "maximum": 9007199254740991
                              },
                              "door": {
                                "type": "string",
                                "pattern": "^[a-z0-9-]+$"
                              }
                            },
                            "required": [
                              "text",
                              "offset",
                              "door"
                            ]
                          }
                        }
                      },
                      "required": [
                        "text",
                        "links"
                      ]
                    }
                  }
                },
                "required": [
                  "overview",
                  "shortAnswer",
                  "paragraphs"
                ]
              }
            },
            "required": [
              "id",
              "revision",
              "evidenceChecksum",
              "cell"
            ]
          }
        }
      },
      "required": [
        "generatedAt",
        "promptVersion",
        "model",
        "fusedPer100",
        "chapters"
      ]
    }
  },
  "required": [
    "place",
    "moment",
    "lede",
    "polityArc",
    "rulers",
    "wars",
    "delta",
    "constellation",
    "nearby",
    "elsewhere"
  ]
}
```

## EntityRecord

The /record/<id> page (entities family): one named thing's honest record — kind, human date line when known, Wikidata identity when resolved (P1584 Pleiades id where asserted), an I1 standing line, the dated joins from the pages that name it, and a demoted outbound Wikipedia row (I3). Unresolved identity ships as absence, never a guess.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "pattern": "^[a-z0-9-]+$"
    },
    "name": {
      "type": "string",
      "minLength": 1
    },
    "kind": {
      "type": "string",
      "enum": [
        "person",
        "place",
        "polity",
        "conflict",
        "work",
        "structure",
        "epidemic",
        "event"
      ]
    },
    "when": {
      "type": "string"
    },
    "identity": {
      "type": "object",
      "properties": {
        "qid": {
          "type": "string",
          "pattern": "^Q\\d+$"
        },
        "pleiadesId": {
          "type": "string",
          "pattern": "^\\d+$"
        },
        "resolvedVia": {
          "type": "string",
          "enum": [
            "p1584",
            "label",
            "owner",
            "briefing"
          ]
        }
      },
      "required": [
        "qid",
        "resolvedVia"
      ]
    },
    "summary": {
      "type": "string",
      "minLength": 1
    },
    "joins": {
      "minItems": 1,
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "page": {
            "type": "string",
            "pattern": "^(year|place|lens)\\/[a-z0-9-]+(\\/-?(0|[1-9]\\d{0,5}))?$"
          },
          "note": {
            "type": "string",
            "minLength": 1
          }
        },
        "required": [
          "page",
          "note"
        ]
      }
    },
    "outbound": {
      "type": "object",
      "properties": {
        "label": {
          "type": "string",
          "const": "Wikipedia"
        },
        "url": {
          "type": "string",
          "format": "uri"
        }
      },
      "required": [
        "label",
        "url"
      ]
    }
  },
  "required": [
    "id",
    "name",
    "kind",
    "summary",
    "joins"
  ]
}
```

## LensMapSnapshot

One lens's grammar on one static year (year-dossier family extension, folded by owner decision at ⑤): extent washes whose depth encodes duration, glyph events, honest gaps. Rings and event coordinates live in the published map frame lon −180..180 / lat −56..88.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "lens": {
      "type": "string",
      "enum": [
        "power-conflict",
        "belief-meaning",
        "knowledge-ideas",
        "society-culture",
        "exchange-movement",
        "crisis-catastrophe"
      ]
    },
    "year": {
      "type": "integer",
      "minimum": -9007199254740991,
      "maximum": 9007199254740991
    },
    "lede": {
      "type": "object",
      "properties": {
        "text": {
          "type": "string",
          "minLength": 1
        },
        "subjects": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "name": {
                "type": "string",
                "minLength": 1
              },
              "door": {
                "type": "string",
                "pattern": "^[a-z0-9-]+$"
              }
            },
            "required": [
              "name",
              "door"
            ]
          }
        },
        "revision": {
          "type": "string",
          "minLength": 1
        },
        "evidenceChecksum": {
          "type": "string",
          "minLength": 64,
          "maxLength": 64
        }
      },
      "required": [
        "text",
        "subjects"
      ]
    },
    "legend": {
      "type": "object",
      "properties": {
        "washes": {
          "type": "string",
          "minLength": 1
        },
        "glyphs": {
          "type": "string",
          "minLength": 1
        }
      },
      "required": [
        "washes",
        "glyphs"
      ]
    },
    "washes": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "minLength": 1
          },
          "name": {
            "type": "string",
            "minLength": 1
          },
          "phase": {
            "type": "string",
            "minLength": 1
          },
          "depth": {
            "type": "number",
            "enum": [
              1,
              2,
              3
            ]
          },
          "text": {
            "type": "string",
            "minLength": 1
          },
          "ring": {
            "minItems": 8,
            "type": "array",
            "items": {
              "type": "array",
              "prefixItems": [
                {
                  "type": "number",
                  "minimum": -180,
                  "maximum": 180
                },
                {
                  "type": "number",
                  "minimum": -56,
                  "maximum": 88
                }
              ],
              "items": false,
              "minItems": 2,
              "maxItems": 2
            }
          }
        },
        "required": [
          "id",
          "name",
          "phase",
          "depth",
          "text",
          "ring"
        ]
      }
    },
    "events": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "minLength": 1
          },
          "kind": {
            "type": "string",
            "enum": [
              "epidemic",
              "famine",
              "earthquake",
              "eruption",
              "flood",
              "panic"
            ]
          },
          "name": {
            "type": "string",
            "minLength": 1
          },
          "when": {
            "type": "string",
            "minLength": 1
          },
          "text": {
            "type": "string",
            "minLength": 1
          },
          "lon": {
            "type": "number",
            "minimum": -180,
            "maximum": 180
          },
          "lat": {
            "type": "number",
            "minimum": -56,
            "maximum": 88
          },
          "door": {
            "type": "string",
            "pattern": "^[a-z0-9-]+$"
          },
          "labelSide": {
            "type": "string",
            "enum": [
              "left",
              "right"
            ]
          }
        },
        "required": [
          "id",
          "kind",
          "name",
          "when",
          "text",
          "lon",
          "lat",
          "labelSide"
        ]
      }
    },
    "gaps": {
      "type": "array",
      "items": {
        "type": "string",
        "minLength": 1
      }
    },
    "provenance": {
      "type": "string",
      "minLength": 1
    }
  },
  "required": [
    "lens",
    "year",
    "lede",
    "legend",
    "washes",
    "events",
    "gaps",
    "provenance"
  ]
}
```

## SearchIndex

The search overlay's index (release family's derived artifact, search/index.json): one entry per published door — records, years, statically served places — each with its standing line (I1). Derived at build time from the release's own inputs, so it can never name an unpublished page (I3); shipped inside the build, checksum-pinned like every artifact — not a sixth family (I4).

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "entries": {
      "minItems": 1,
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "href": {
            "type": "string",
            "pattern": "^\\/(record\\/[a-z0-9-]+|year\\/-?(0|[1-9]\\d{0,5})|place\\/[a-z0-9-]+\\/-?(0|[1-9]\\d{0,5}))$"
          },
          "section": {
            "type": "string",
            "enum": [
              "record",
              "year",
              "place"
            ]
          },
          "title": {
            "type": "string",
            "minLength": 1
          },
          "detail": {
            "type": "string",
            "minLength": 1
          }
        },
        "required": [
          "href",
          "section",
          "title",
          "detail"
        ]
      }
    }
  },
  "required": [
    "entries"
  ]
}
```

## WalkIndex

The serendipity landing's walk index (release family's derived artifact, walks/index.json): the first curated walks (P4 ㉗), each a human-pinned sequence of published doors with a one-line hand-off at every step. Step display names are derived at build time from the published artifacts the doors resolve to, so labels cannot drift from the pages they open; the index is compiled inside the release from its own inputs (I3), shipped checksum-pinned like every artifact — not a sixth family (I4).

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "format": {
      "type": "string",
      "const": "palimpsest-walks-v1"
    },
    "walks": {
      "minItems": 1,
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "pattern": "^[a-z0-9-]+$"
          },
          "title": {
            "type": "string",
            "minLength": 1
          },
          "standfirst": {
            "type": "string",
            "minLength": 1
          },
          "steps": {
            "minItems": 4,
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "href": {
                  "type": "string",
                  "pattern": "^\\/(record\\/[a-z0-9-]+|year\\/-?(0|[1-9]\\d{0,5})|place\\/[a-z0-9-]+\\/-?(0|[1-9]\\d{0,5}))$"
                },
                "name": {
                  "type": "string",
                  "minLength": 1
                },
                "line": {
                  "type": "string",
                  "minLength": 1
                }
              },
              "required": [
                "href",
                "name",
                "line"
              ]
            }
          }
        },
        "required": [
          "id",
          "title",
          "standfirst",
          "steps"
        ]
      }
    }
  },
  "required": [
    "format",
    "walks"
  ]
}
```

## GroundIndex

The who-walked-this-ground index (release family's derived artifact, ground/index.json, P4 ㉘): every seated place of the committed briefing joins with the people tied to it and the events pinned to it, each row carrying its dated line (I1) and its record door when one is published (I3). The browser ranks seats by distance from the visitor's location and renders the ground under them; compiled inside the release from its own inputs, shipped checksum-pinned like every artifact — not a sixth family (I4).

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "format": {
      "type": "string",
      "const": "palimpsest-ground-v1"
    },
    "seats": {
      "minItems": 1,
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "slug": {
            "type": "string",
            "pattern": "^[a-z0-9-]+$"
          },
          "name": {
            "type": "string",
            "minLength": 1
          },
          "lon": {
            "type": "number",
            "minimum": -180,
            "maximum": 180
          },
          "lat": {
            "type": "number",
            "minimum": -56,
            "maximum": 88
          },
          "moment": {
            "type": "integer",
            "minimum": -9007199254740991,
            "maximum": 9007199254740991
          },
          "era": {
            "type": "string",
            "minLength": 1
          },
          "door": {
            "type": "string",
            "pattern": "^[a-z0-9-]+$"
          },
          "href": {
            "type": "string",
            "pattern": "^\\/(record\\/[a-z0-9-]+|place\\/[a-z0-9-]+\\/-?(0|[1-9]\\d{0,5}))$"
          },
          "evidence": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "kind": {
                  "type": "string",
                  "enum": [
                    "person",
                    "conflict",
                    "work",
                    "structure"
                  ]
                },
                "name": {
                  "type": "string",
                  "minLength": 1
                },
                "line": {
                  "type": "string",
                  "minLength": 1
                },
                "year": {
                  "type": "integer",
                  "minimum": -9007199254740991,
                  "maximum": 9007199254740991
                },
                "door": {
                  "type": "string",
                  "pattern": "^[a-z0-9-]+$"
                }
              },
              "required": [
                "kind",
                "name",
                "line"
              ]
            }
          }
        },
        "required": [
          "slug",
          "name",
          "lon",
          "lat",
          "moment",
          "era",
          "door",
          "href",
          "evidence"
        ]
      }
    }
  },
  "required": [
    "format",
    "seats"
  ]
}
```

## TilesManifest

The tiles family (tiles/manifest.json): the base land layer, one PMTiles archive per era of the polity layer, and the optional OHM city-detail archive (P3 ㉕b, z8+, with minZoom ≤ maxZoom enforced by the build gate and the parser's exclusions reported), each content-addressed (tiles/<id>-<sha8>.pmtiles, immutable) and pinned by sha256. Sources are the pinned Cliopatria + Natural Earth + OpenHistoricalMap revisions the tiles derive from (I6). Verified at build/publish time; clients follow the manifest.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "generatedAt": {
      "type": "string",
      "minLength": 1
    },
    "eras": {
      "minItems": 1,
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "pattern": "^[a-z][a-z0-9-]*$"
          },
          "file": {
            "type": "string",
            "pattern": "^tiles\\/[a-z0-9-]+-[a-f0-9]{8}\\.pmtiles$"
          },
          "sha256": {
            "type": "string",
            "pattern": "^[a-f0-9]{64}$"
          },
          "bytes": {
            "type": "integer",
            "exclusiveMinimum": 0,
            "maximum": 9007199254740991
          },
          "startYear": {
            "type": "integer",
            "minimum": -9007199254740991,
            "maximum": 9007199254740991
          },
          "endYear": {
            "type": "integer",
            "minimum": -9007199254740991,
            "maximum": 9007199254740991
          },
          "featureCount": {
            "type": "integer",
            "minimum": 0,
            "maximum": 9007199254740991
          }
        },
        "required": [
          "id",
          "file",
          "sha256",
          "bytes",
          "startYear",
          "endYear",
          "featureCount"
        ]
      }
    },
    "base": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "pattern": "^[a-z][a-z0-9-]*$"
        },
        "file": {
          "type": "string",
          "pattern": "^tiles\\/[a-z0-9-]+-[a-f0-9]{8}\\.pmtiles$"
        },
        "sha256": {
          "type": "string",
          "pattern": "^[a-f0-9]{64}$"
        },
        "bytes": {
          "type": "integer",
          "exclusiveMinimum": 0,
          "maximum": 9007199254740991
        }
      },
      "required": [
        "id",
        "file",
        "sha256",
        "bytes"
      ]
    },
    "detail": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "pattern": "^[a-z][a-z0-9-]*$"
        },
        "file": {
          "type": "string",
          "pattern": "^tiles\\/[a-z0-9-]+-[a-f0-9]{8}\\.pmtiles$"
        },
        "sha256": {
          "type": "string",
          "pattern": "^[a-f0-9]{64}$"
        },
        "bytes": {
          "type": "integer",
          "exclusiveMinimum": 0,
          "maximum": 9007199254740991
        },
        "minZoom": {
          "type": "integer",
          "minimum": 0,
          "maximum": 22
        },
        "maxZoom": {
          "type": "integer",
          "minimum": 0,
          "maximum": 22
        },
        "featureCount": {
          "type": "integer",
          "minimum": 0,
          "maximum": 9007199254740991
        },
        "boundariesDropped": {
          "type": "integer",
          "minimum": 0,
          "maximum": 9007199254740991
        },
        "skipped": {
          "type": "object",
          "properties": {
            "unparsableDate": {
              "type": "integer",
              "minimum": 0,
              "maximum": 9007199254740991
            },
            "noGeometry": {
              "type": "integer",
              "minimum": 0,
              "maximum": 9007199254740991
            },
            "unclosedRings": {
              "type": "integer",
              "minimum": 0,
              "maximum": 9007199254740991
            },
            "innerRings": {
              "type": "integer",
              "minimum": 0,
              "maximum": 9007199254740991
            },
            "containers": {
              "type": "integer",
              "minimum": 0,
              "maximum": 9007199254740991
            },
            "unnamedOtherNodes": {
              "type": "integer",
              "minimum": 0,
              "maximum": 9007199254740991
            },
            "memberNoGeometry": {
              "type": "integer",
              "minimum": 0,
              "maximum": 9007199254740991
            }
          },
          "required": [
            "unparsableDate",
            "noGeometry",
            "unclosedRings",
            "innerRings",
            "containers",
            "unnamedOtherNodes",
            "memberNoGeometry"
          ]
        }
      },
      "required": [
        "id",
        "file",
        "sha256",
        "bytes",
        "minZoom",
        "maxZoom",
        "featureCount",
        "boundariesDropped",
        "skipped"
      ]
    },
    "sources": {
      "minItems": 1,
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "sourceId": {
            "type": "string",
            "minLength": 1
          },
          "recordId": {
            "type": "string",
            "minLength": 1
          },
          "title": {
            "type": "string",
            "minLength": 1
          },
          "url": {
            "type": "string",
            "minLength": 1
          },
          "version": {
            "type": "string",
            "minLength": 1
          },
          "checksumSha256": {
            "type": "string",
            "pattern": "^[a-f0-9]{64}$"
          }
        },
        "required": [
          "sourceId",
          "recordId",
          "title",
          "url",
          "version",
          "checksumSha256"
        ]
      }
    }
  },
  "required": [
    "generatedAt",
    "eras",
    "base",
    "sources"
  ]
}
```
