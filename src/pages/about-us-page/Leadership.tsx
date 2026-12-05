import React, { useMemo } from 'react'
import { shuffle } from 'underscore'
import teamMembers from './teamMembers.json'

interface ITeamMember {
  name: string
  title: string
  email?: string
  image?: string
  instagram?: string
  strava?: string
  twitter?: string
  linkedin?: string
  facebook?: string
  medium?: string
  website?: string
}

const leadership: ITeamMember[] = teamMembers as ITeamMember[]

const getInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

const getTeam = (members: ITeamMember[]) => {
  return members.map((member, index) => {
    const hasLinks = Boolean(
      member.website ||
      member.email ||
      member.facebook ||
      member.linkedin ||
      member.twitter ||
      member.instagram ||
      member.strava ||
      member.medium
    )
    return (
      <div className="col-12 col-sm-6 col-md-4 col-lg-3 mb-4 d-flex" key={`${member.name}-${index}`}>
        <div className="team_item w-100">
          <div className="team_img">
            {member.image ? (
              <img
                className="rounded-circle"
                src={`img/team/${member.image}`}
                alt={member.name}
              />
            ) : (
              <div className="team_img_placeholder rounded-circle" aria-hidden="true">
                {getInitials(member.name)}
              </div>
            )}
          </div>
          <div className="team_name">
            <h4>{member.name}</h4>
            <p>{member.title}</p>
          </div>
          {hasLinks && (
            <div className="team_social_links">
              {member.website && (
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`https://${member.website}`}
                  aria-label={`${member.name} website`}
                >
                  <i className="fas fa-link" />
                </a>
              )}
              {member.email && (
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`mailto:${member.email}`}
                  aria-label={`Email ${member.name}`}
                >
                  <i className="fas fa-envelope" />
                </a>
              )}
              {member.facebook && (
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`https://www.facebook.com/${member.facebook}`}
                  aria-label={`${member.name} on Facebook`}
                >
                  <i className="fab fa-facebook-f" />
                </a>
              )}
              {member.linkedin && (
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`https://www.linkedin.com/in/${member.linkedin}`}
                  aria-label={`${member.name} on LinkedIn`}
                >
                  <i className="fab fa-linkedin-in" />
                </a>
              )}
              {member.twitter && (
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`https://twitter.com/${member.twitter}`}
                  aria-label={`${member.name} on Twitter`}
                >
                  <i className="fab fa-twitter" />
                </a>
              )}
              {member.instagram && (
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`https://www.instagram.com/${member.instagram}`}
                  aria-label={`${member.name} on Instagram`}
                >
                  <i className="fab fa-instagram" />
                </a>
              )}
              {member.strava && (
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`https://www.strava.com/athletes/${member.strava}`}
                  aria-label={`${member.name} on Strava`}
                >
                  <i className="fab fa-strava" />
                </a>
              )}
              {member.medium && (
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`https://${member.medium}.medium.com`}
                  aria-label={`${member.name} on Medium`}
                >
                  <i className="fab fa-medium" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    )
  })
}

function Team() {
  const shuffledLeadership = useMemo(() => shuffle(leadership), [])

  return (
    <section className="team_area p_120">
      <div className="container">
        <div className="main_title">
          <h2>Leadership</h2>
          <p>The volunteers organizing our runs, community events, and club operations</p>
        </div>
        <div className="row team_inner">{getTeam(shuffledLeadership)}</div>
      </div>
    </section>
  )
}

export default Team
